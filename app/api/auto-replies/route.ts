import { NextRequest, NextResponse } from "next/server";
import { hasValidApiKey } from "@/lib/apiKey";
import {
  claimAutoReply,
  extractReplyAddress,
  isAutoReplyKind,
  type AutoReplyKind,
} from "@/lib/autoReply";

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
