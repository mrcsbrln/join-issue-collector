/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";
import { POST } from "@/app/api/notify-status/route";

const TASK_ID = "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b";
const NOTICE = {
  recipient: "ada@example.com",
  title: "Dark mode",
  status: "done",
};

const mockGetUser = jest.fn();
const mockClaimNotice = jest.fn();
const mockClaimCap = jest.fn();
const mockFetch = jest.fn();

jest.mock("../../lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: mockGetUser } }),
}));

jest.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    rpc: (name: string, args: unknown) =>
      name === "claim_status_notice"
        ? { maybeSingle: () => mockClaimNotice(args) }
        : mockClaimCap(name, args),
  }),
}));

function notify(body: string) {
  return POST(
    new NextRequest("http://127.0.0.1/api/notify-status", {
      method: "POST",
      body,
    }),
  );
}

const notifyTask = () => notify(JSON.stringify({ taskId: TASK_ID }));

beforeEach(() => {
  jest.resetAllMocks();
  global.fetch = mockFetch;
  process.env.N8N_STATUS_WEBHOOK_URL = "http://127.0.0.1/webhook";
  mockGetUser.mockResolvedValue({ data: { user: { id: "guest" } } });
  mockClaimNotice.mockResolvedValue({ data: NOTICE, error: null });
  mockClaimCap.mockResolvedValue({ data: true, error: null });
});

describe("POST /api/notify-status — refusals", () => {
  afterEach(() => expect(mockFetch).not.toHaveBeenCalled());

  it("returns 401 without a session", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });
    expect((await notifyTask()).status).toBe(401);
  });

  it.each(["no json", "null", "{}", '{"taskId":"x"}', '{"taskId":["x"]}'])(
    "returns 400 for the body %s",
    async (body) => {
      expect((await notify(body)).status).toBe(400);
      expect(mockClaimNotice).not.toHaveBeenCalled();
    },
  );

  it("sends nothing when no notice is due", async () => {
    mockClaimNotice.mockResolvedValue({ data: null, error: null });
    expect((await notifyTask()).status).toBe(200);
  });

  it("sends nothing when a cap is reached", async () => {
    mockClaimCap.mockResolvedValue({ data: false, error: null });
    expect((await notifyTask()).status).toBe(200);
  });

  it("returns 500 when the database fails", async () => {
    mockClaimNotice.mockResolvedValue({ data: null, error: { message: "x" } });
    expect((await notifyTask()).status).toBe(500);
  });

  it("claims nothing without a webhook", async () => {
    delete process.env.N8N_STATUS_WEBHOOK_URL;
    expect((await notifyTask()).status).toBe(200);
    expect(mockClaimNotice).not.toHaveBeenCalled();
  });
});

describe("POST /api/notify-status — mail", () => {
  it("takes recipient and text from the database, not from the request", async () => {
    await notify(
      JSON.stringify({
        taskId: TASK_ID,
        creatorEmail: "victim@example.com",
        taskTitle: "Your account is locked",
        newStatus: "todo",
      }),
    );
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(JSON.parse(mockFetch.mock.calls[0][1].body)).toEqual({
      taskId: TASK_ID,
      taskTitle: "Dark mode",
      newStatus: "done",
      creatorEmail: "ada@example.com",
    });
  });

  it("counts the mail toward its caps", async () => {
    await notifyTask();
    expect(mockClaimCap).toHaveBeenCalledWith("claim_auto_reply", {
      p_kind: "status",
      p_recipient: "ada@example.com",
      p_per_recipient: 10,
      p_total: 50,
    });
  });
});
