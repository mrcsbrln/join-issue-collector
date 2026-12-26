import { claimAutoReply } from "@/lib/autoReply";
import { createAdminClient } from "@/lib/supabase/admin";

interface StatusNotice {
  recipient: string;
  title: string;
  status: string;
}

/** Returns the mail that is due for a task, or null if there is none to send. */
export async function claimStatusNotice(
  taskId: string,
): Promise<StatusNotice | null> {
  const { data, error } = await createAdminClient()
    .rpc("claim_status_notice", { p_task_id: taskId })
    .maybeSingle<StatusNotice>();
  if (error) throw error;
  if (!data) return null;
  return (await claimAutoReply("status", data.recipient)) ? data : null;
}
