/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

const mockGetUser = jest.fn();

jest.mock("@supabase/ssr", () => ({
  createServerClient: () => ({ auth: { getUser: mockGetUser } }),
}));

const BASE_URL = "http://localhost:3000";
const originalEnv = process.env;

async function getRedirect(path: string) {
  const response = await proxy(new NextRequest(BASE_URL + path));
  return response.headers.get("location");
}

beforeEach(() => {
  process.env = {
    ...originalEnv,
    NEXT_PUBLIC_SUPABASE_URL: "http://supabase.test",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
  };
});

afterAll(() => {
  process.env = originalEnv;
});

describe("proxy without a session", () => {
  beforeEach(() => mockGetUser.mockResolvedValue({ data: { user: null } }));

  it.each(["/summary", "/board", "/add-task", "/contacts", "/help", "/loginx"])(
    "redirects %s to /login",
    async (path) => {
      expect(await getRedirect(path)).toBe(`${BASE_URL}/login`);
    },
  );

  it.each([
    "/",
    "/stakeholder",
    "/login",
    "/register",
    "/legal-notice",
    "/privacy-policy",
    "/opengraph-image",
    "/api/tasks",
    "/api/auto-replies",
    "/api/daily-limit",
    "/api/mails/move",
    "/api/notify-status",
  ])("lets %s through", async (path) => {
    expect(await getRedirect(path)).toBeNull();
  });
});

describe("proxy with a session", () => {
  beforeEach(() =>
    mockGetUser.mockResolvedValue({ data: { user: { id: "1" } } }),
  );

  it("lets /board through", async () => {
    expect(await getRedirect("/board")).toBeNull();
  });

  it.each(["/login", "/register"])("redirects %s to /summary", async (path) => {
    expect(await getRedirect(path)).toBe(`${BASE_URL}/summary`);
  });
});
