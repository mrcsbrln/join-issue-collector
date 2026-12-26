import { createAdminClient } from "@/lib/supabase/admin";

export const DAILY_LIMIT = 10;

function buildStatus(count: number, limitReached: boolean) {
  const date = new Date().toISOString().split("T")[0];
  return { date, count, limit: DAILY_LIMIT, limitReached };
}

async function claim(
  name: "reserve_ticket_slot" | "claim_ticket_creation",
): Promise<boolean> {
  const { data, error } = await createAdminClient().rpc(name, {
    p_limit: DAILY_LIMIT,
  });
  if (error) throw error;
  return data === true;
}

/** Reads the counter. If that fails, the limit counts as reached. */
export async function getDailyLimitStatus() {
  const { data, error } = await createAdminClient()
    .from("ticket_slots")
    .select("used")
    .eq("day", new Date().toISOString().split("T")[0])
    .maybeSingle<{ used: number }>();
  const count = error ? DAILY_LIMIT : (data?.used ?? 0);
  return buildStatus(count, count >= DAILY_LIMIT);
}

/** Uses up one slot. `limitReached` means that this mail did not get one. */
export async function reserveTicketSlot() {
  const reserved = await claim("reserve_ticket_slot");
  const { count } = await getDailyLimitStatus();
  return buildStatus(count, !reserved);
}

/** Counts one ticket creation. Returns false if the limit is reached. */
export function claimTicketCreation(): Promise<boolean> {
  return claim("claim_ticket_creation");
}
