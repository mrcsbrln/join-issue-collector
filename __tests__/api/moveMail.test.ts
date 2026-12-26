/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";
import { POST } from "@/app/api/mails/move/route";

const VALID_KEY = "test-secret-key";
const mockClient = {
  on: jest.fn(),
  connect: jest.fn(),
  list: jest.fn(),
  mailboxOpen: jest.fn(),
  search: jest.fn(),
  messageMove: jest.fn(),
  close: jest.fn(),
};
const mockImapFlow = jest.fn();

jest.mock("imapflow", () => ({
  ImapFlow: function ImapFlow(options: unknown) {
    mockImapFlow(options);
    return mockClient;
  },
}));

function move(body: unknown, apiKey = VALID_KEY) {
  return POST(
    new NextRequest("http://127.0.0.1/api/mails/move", {
      method: "POST",
      headers: { "x-api-key": apiKey },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  jest.resetAllMocks();
  process.env.JOIN_API_KEY = VALID_KEY;
  process.env.IMAP_PASSWORD = "mail-password";
  mockClient.list.mockResolvedValue([
    { name: "INBOX", path: "INBOX" },
    { name: "Erledigt", path: "INBOX.Erledigt" },
    { name: "zu bearbeiten", path: "INBOX.zu bearbeiten" },
  ]);
  mockClient.search.mockResolvedValue([3]);
  mockClient.messageMove.mockResolvedValue({ path: "INBOX" });
});

describe("POST /api/mails/move — refusals", () => {
  it("returns 401 for a wrong API key", async () => {
    const res = await move({ uid: 3, folder: "erledigt" }, "wrong-key");
    expect(res.status).toBe(401);
  });

  it.each([
    "no json",
    null,
    { folder: "erledigt" },
    { uid: "3", folder: "erledigt" },
    { uid: "1:*", folder: "erledigt" },
    { uid: 0, folder: "erledigt" },
    { uid: 1.5, folder: "erledigt" },
    { uid: 2 ** 32, folder: "erledigt" },
    { uid: 3 },
    { uid: 3, folder: "Trash" },
    { uid: 3, folder: ["erledigt"] },
  ])("returns 400 for %j", async (body) => {
    expect((await move(body)).status).toBe(400);
  });

  afterEach(() => expect(mockImapFlow).not.toHaveBeenCalled());
});

describe("POST /api/mails/move — move", () => {
  it.each([
    ["erledigt", "INBOX.Erledigt"],
    ["zu bearbeiten", "INBOX.zu bearbeiten"],
  ])("moves one mail to %s", async (folder, path) => {
    const res = await move({ uid: 3, folder });
    expect(res.status).toBe(200);
    expect(mockClient.mailboxOpen).toHaveBeenCalledWith("INBOX");
    expect(mockClient.messageMove).toHaveBeenCalledWith("3", path, {
      uid: true,
    });
    expect(mockClient.close).toHaveBeenCalled();
  });

  it("returns 404 when the mail is not in the inbox", async () => {
    mockClient.search.mockResolvedValue([]);
    expect((await move({ uid: 3, folder: "erledigt" })).status).toBe(404);
    expect(mockClient.messageMove).not.toHaveBeenCalled();
  });
});

describe("POST /api/mails/move — failures", () => {
  async function expectFailure(message: string) {
    const res = await move({ uid: 3, folder: "erledigt" });
    expect(res.status).toBe(500);
    expect((await res.json()).error).toContain(message);
  }

  it("names a missing password", async () => {
    delete process.env.IMAP_PASSWORD;
    await expectFailure("IMAP_PASSWORD is not set");
  });

  it("names a failed login and closes the connection", async () => {
    mockClient.connect.mockRejectedValue(new Error("Command failed"));
    await expectFailure("Could not log in");
    expect(mockClient.close).toHaveBeenCalled();
  });

  it("names a missing folder", async () => {
    mockClient.list.mockResolvedValue([{ name: "INBOX", path: "INBOX" }]);
    await expectFailure('no folder "erledigt"');
    expect(mockClient.messageMove).not.toHaveBeenCalled();
  });

  it("reports a refused move", async () => {
    mockClient.messageMove.mockResolvedValue(false);
    await expectFailure("refused the move");
  });

  it("hides the details of unknown errors", async () => {
    mockClient.mailboxOpen.mockRejectedValue(new Error("internal detail"));
    await expectFailure("Failed to move the mail");
  });
});
