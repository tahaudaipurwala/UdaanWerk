import { randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export async function createDeleteDsarRequest(userId: string) {
  const admin = createAdminClient();
  const confirmToken = randomBytes(24).toString("hex");
  const { data, error } = await admin
    .from("dsar_requests")
    .insert({
      user_id: userId,
      kind: "delete",
      status: "pending",
      confirm_token: confirmToken,
    })
    .select("id, confirm_token")
    .single();
  if (error) throw new Error(error.message);
  return data;
}

/**
 * Hard-deletes all user rows across every user-owned table and storage bucket.
 */
export async function executeHardDeleteUser(userId: string): Promise<{
  deletedTables: string[];
}> {
  const admin = createAdminClient();

  // Delete storage objects under user's LinkedIn PDF folder
  const { data: files } = await admin.storage
    .from("linkedin-uploads")
    .list(userId);
  if (files && files.length > 0) {
    await admin.storage
      .from("linkedin-uploads")
      .remove(files.map((f) => `${userId}/${f.name}`));
  }

  const userTables = [
    "api_tokens",
    "webhook_endpoints",
    "custom_domains",
    "watchlist",
    "skill_evidence",
    "evidence_signals",
    "interview_practice_notes",
    "cover_letters",
    "applications",
    "generations",
    "jobs",
    "resume_picks",
    "credentials",
    "achievements",
    "linkedin_uploads",
    "sources",
    "github_tokens",
    "api_keys",
    "subscriptions",
    "funnel_events",
    "experiment_assignments",
    "master_profiles",
  ] as const;

  for (const table of userTables) {
    await admin.from(table).delete().eq("user_id", userId);
  }

  await admin
    .from("dsar_requests")
    .update({ status: "completed", completed_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("kind", "delete");

  await admin.from("profiles").delete().eq("id", userId);

  return { deletedTables: [...userTables, "profiles"] };
}
