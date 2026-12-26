import { timingSafeEqual } from "crypto";

export function hasValidApiKey(request: Request): boolean {
  const provided = Buffer.from(request.headers.get("x-api-key") ?? "");
  const expected = Buffer.from(process.env.JOIN_API_KEY ?? "");
  return (
    expected.length > 0 &&
    provided.length === expected.length &&
    timingSafeEqual(provided, expected)
  );
}
