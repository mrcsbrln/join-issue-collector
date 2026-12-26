import { NextRequest, NextResponse } from "next/server";
import { hasValidApiKey } from "@/lib/apiKey";
import {
  isMailFolder,
  isMailUid,
  MailboxError,
  moveMail,
  type MailFolder,
} from "@/lib/mailbox";

function refuse(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

async function answerMove(uid: number, folder: MailFolder) {
  try {
    const moved = await moveMail(uid, folder);
    if (!moved) return refuse("The mail is not in the inbox", 404);
    return NextResponse.json({ uid, folder });
  } catch (error) {
    const known = error instanceof MailboxError;
    return refuse(known ? error.message : "Failed to move the mail", 500);
  }
}

// n8n has no node that moves mails. The workflow calls this as its last step.
export async function POST(request: NextRequest) {
  if (!hasValidApiKey(request)) return refuse("Unauthorized", 401);
  const body = await request.json().catch(() => null);
  if (!isMailUid(body?.uid)) return refuse("Invalid uid", 400);
  if (!isMailFolder(body.folder)) return refuse("Unknown folder", 400);
  return answerMove(body.uid, body.folder);
}
