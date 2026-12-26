/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";
import { POST } from "@/app/api/daily-limit/route";
import { getDailyLimitStatus } from "@/lib/dailyLimit";

const VALID_KEY = "test-secret-key";
const mockRpc = jest.fn();
const mockRead = jest.fn();

jest.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    rpc: mockRpc,
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: mockRead }) }),
    }),
  }),
}));

function reserve(apiKey = VALID_KEY) {
  return POST(
    new NextRequest("http://127.0.0.1/api/daily-limit", {
      method: "POST",
      headers: { "x-api-key": apiKey },
    }),
  );
}

beforeEach(() => {
  jest.resetAllMocks();
  process.env.JOIN_API_KEY = VALID_KEY;
  mockRpc.mockResolvedValue({ data: true, error: null });
  mockRead.mockResolvedValue({ data: { used: 10 }, error: null });
});

describe("POST /api/daily-limit", () => {
  it("returns 401 for a wrong API key", async () => {
    expect((await reserve("wrong-key")).status).toBe(401);
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("lets the mail with the last slot through", async () => {
    const res = await reserve();
    expect(mockRpc).toHaveBeenCalledWith("reserve_ticket_slot", {
      p_limit: 10,
    });
    expect(await res.json()).toMatchObject({ count: 10, limitReached: false });
  });

  it("reports the limit when no slot is left", async () => {
    mockRpc.mockResolvedValue({ data: false, error: null });
    const res = await reserve();
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ limitReached: true });
  });

  it("returns 500 when the reservation fails", async () => {
    mockRpc.mockResolvedValue({ data: null, error: { message: "DB error" } });
    expect((await reserve()).status).toBe(500);
  });
});

describe("getDailyLimitStatus", () => {
  it.each([
    [{ data: null, error: null }, 0, false],
    [{ data: { used: 9 }, error: null }, 9, false],
    [{ data: { used: 10 }, error: null }, 10, true],
    [{ data: null, error: { message: "DB error" } }, 10, true],
  ])("reads %j", async (result, count, limitReached) => {
    mockRead.mockResolvedValue(result);
    expect(await getDailyLimitStatus()).toMatchObject({ count, limitReached });
  });
});
