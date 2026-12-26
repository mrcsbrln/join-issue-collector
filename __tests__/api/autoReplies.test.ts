/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";
import { POST } from "@/app/api/auto-replies/route";

const VALID_KEY = "test-secret-key";
const VALID_BODY = { kind: "notice", from: "Ada <Ada@example.com>" };

const mockRpc = jest.fn();

jest.mock("@supabase/supabase-js", () => ({
  createClient: () => ({ rpc: mockRpc }),
}));

function post(body: string, apiKey?: string) {
  return POST(
    new NextRequest("http://127.0.0.1/api/auto-replies", {
      method: "POST",
      headers: apiKey ? { "x-api-key": apiKey } : {},
      body,
    }),
  );
}

const claim = (body: unknown) => post(JSON.stringify(body), VALID_KEY);

beforeEach(() => {
  process.env.JOIN_API_KEY = VALID_KEY;
  mockRpc.mockReset();
  mockRpc.mockResolvedValue({ data: true, error: null });
});

describe("POST /api/auto-replies — refusals", () => {
  it.each([undefined, "wrong-key", "test-secret-keY"])(
    "returns 401 for the API key %p",
    async (apiKey) => {
      const res = await post(JSON.stringify(VALID_BODY), apiKey);
      expect(res.status).toBe(401);
      expect(mockRpc).not.toHaveBeenCalled();
    },
  );

  it("returns 401 when no API key is configured", async () => {
    delete process.env.JOIN_API_KEY;
    expect((await post(JSON.stringify(VALID_BODY), "")).status).toBe(401);
  });

  it.each(["no json", "null", "{}", '{"kind":"toString"}'])(
    "returns 400 for the body %s",
    async (body) => {
      expect((await post(body, VALID_KEY)).status).toBe(400);
      expect(mockRpc).not.toHaveBeenCalled();
    },
  );

  it("returns 422 when From has no address", async () => {
    expect((await claim({ kind: "notice", from: "Ada" })).status).toBe(422);
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("returns 429 when a cap is reached", async () => {
    mockRpc.mockResolvedValue({ data: false, error: null });
    expect((await claim(VALID_BODY)).status).toBe(429);
  });

  it("returns 500 when the claim fails", async () => {
    mockRpc.mockResolvedValue({ data: null, error: { message: "DB error" } });
    expect((await claim(VALID_BODY)).status).toBe(500);
  });
});

describe("POST /api/auto-replies — claims", () => {
  it.each([
    ["notice", 1, 50],
    ["confirmation", 10, 10],
  ])("claims a %s under its caps", async (kind, perRecipient, total) => {
    const res = await claim({ ...VALID_BODY, kind });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ recipient: "Ada@example.com" });
    expect(mockRpc).toHaveBeenCalledWith("claim_auto_reply", {
      p_kind: kind,
      p_recipient: "ada@example.com",
      p_per_recipient: perRecipient,
      p_total: total,
    });
  });
});
