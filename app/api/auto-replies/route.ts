import { timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  claimAutoReply,
  extractReplyAddress,
  isAutoReplyKind,
  type AutoReplyKind,
} from "@/lib/autoReply";

function hasValidApiKey(request: NextRequest): boolean {
  const provided = Buffer.from(request.headers.get("x-api-key") ?? "");
  const expected = Buffer.from(process.env.JOIN_API_KEY ?? "");
  return (
    expected.length > 0 &&
    provided.length === expected.length &&
    timingSafeEqual(provided, expected)
  );
}

function refuse(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

async function answerClaim(kind: AutoReplyKind, recipient: string) {
  try {
    const claimed = await claimAutoReply(kind, recipient);
    if (!claimed) return refuse("Reply limit reached", 429);
    return NextResponse.json({ recipient });
  } catch {
    return refuse("Failed to claim reply", 500);
  }
}

// The workflow sends an automatic reply only on a 200, and only to `recipient`.
export async function POST(request: NextRequest) {
  if (!hasValidApiKey(request)) return refuse("Unauthorized", 401);
  const body = await request.json().catch(() => null);
  if (!isAutoReplyKind(body?.kind)) return refuse("Unknown kind", 400);
  const recipient = extractReplyAddress(body.from);
  if (!recipient) return refuse("No reply address in from", 422);
  return answerClaim(body.kind, recipient);
}
