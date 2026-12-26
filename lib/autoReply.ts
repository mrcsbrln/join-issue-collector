import { createClient } from "@supabase/supabase-js";
import { DAILY_LIMIT } from "@/lib/dailyLimit";

// Replies per UTC day. Each ticket gets a confirmation, so the ticket limit is
// its cap. A notice is the limit mail or the error mail.
const REPLY_LIMITS = {
  confirmation: { perRecipient: DAILY_LIMIT, total: DAILY_LIMIT },
  notice: { perRecipient: 1, total: 50 },
};

export type AutoReplyKind = keyof typeof REPLY_LIMITS;

const MAX_HEADER_LENGTH = 2000;

const QUOTED = String.raw`"(?:[^"\\]|\\.)*"`;
// "<" and ">" are left out of quoted local parts: SMTP clients refuse them.
const LOCAL_PART = String.raw`(?:"(?:[^"\\<>]|\\[^<>])*"|[^\s"<>(),:;@\[\]\\])+`;
const DOMAIN = String.raw`\[[^\s"<>\[\]\\]+\]|[^\s"<>(),:;@\[\]\\]+`;
const ADDRESS = String.raw`(${LOCAL_PART})\s*@\s*(${DOMAIN})`;

// The QUOTED branch consumes display names, so no address inside one matches.
const BRACKETED_ADDRESS = new RegExp(`<\\s*${ADDRESS}\\s*>|${QUOTED}`, "g");
const BARE_ADDRESS = new RegExp(`${ADDRESS}|${QUOTED}`, "g");

function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
}

export function isAutoReplyKind(kind: unknown): kind is AutoReplyKind {
  return typeof kind === "string" && Object.hasOwn(REPLY_LIMITS, kind);
}

/** Replaces comments outside quoted strings, nested ones too, with spaces. */
function stripComments(text: string): string {
  let depth = 0;
  let quoted = false;
  let kept = "";
  for (const [char] of text.matchAll(/\\?[^]/g)) {
    const closes = char === ")" && !quoted && depth > 0;
    if (char === '"' && depth === 0) quoted = !quoted;
    if (char === "(" && !quoted) depth += 1;
    if (closes) depth -= 1;
    if (depth === 0) kept += closes ? " " : char;
  }
  return depth === 0 ? kept : text;
}

function firstAddress(text: string, pattern: RegExp): string | null {
  for (const [, localPart, domain] of text.matchAll(pattern)) {
    if (localPart) return `${localPart}@${domain}`;
  }
  return null;
}

/** Returns the one address that a reply to this From header goes to. */
export function extractReplyAddress(from: unknown): string | null {
  if (typeof from !== "string" || from.length > MAX_HEADER_LENGTH) return null;
  const header = stripComments(from.replace(/[\r\n]+/g, ""));
  return (
    firstAddress(header, BRACKETED_ADDRESS) ??
    firstAddress(header, BARE_ADDRESS)
  );
}

/** Records the reply and returns true, or returns false if a cap is reached. */
export async function claimAutoReply(
  kind: AutoReplyKind,
  recipient: string,
): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin().rpc("claim_auto_reply", {
    p_kind: kind,
    p_recipient: recipient.toLowerCase(),
    p_per_recipient: REPLY_LIMITS[kind].perRecipient,
    p_total: REPLY_LIMITS[kind].total,
  });
  if (error) throw error;
  return data === true;
}
