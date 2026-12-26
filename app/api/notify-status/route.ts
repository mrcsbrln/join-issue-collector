import { NextRequest, NextResponse } from "next/server";
import { claimStatusNotice } from "@/lib/statusNotice";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

async function isSignedIn(): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user !== null;
}

async function sendNotice(url: string, taskId: string) {
  const notice = await claimStatusNotice(taskId);
  if (!notice) return;
  await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      taskId,
      taskTitle: notice.title,
      newStatus: notice.status,
      creatorEmail: notice.recipient,
    }),
  });
}

async function answerNotify(taskId: string) {
  const url = process.env.N8N_STATUS_WEBHOOK_URL;
  try {
    if (url) await sendNotice(url, taskId);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to notify" }, { status: 500 });
  }
}

// The client only names the task. Guests can call this route, so recipient and
// text must never come from the request or from a column that they can edit.
export async function POST(request: NextRequest) {
  if (!(await isSignedIn())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const taskId = (await request.json().catch(() => null))?.taskId;
  if (typeof taskId !== "string" || !UUID.test(taskId)) {
    return NextResponse.json({ error: "Invalid taskId" }, { status: 400 });
  }
  return answerNotify(taskId);
}
