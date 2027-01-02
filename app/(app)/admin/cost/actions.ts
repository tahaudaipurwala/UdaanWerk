"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

function isAdmin(email: string | undefined): boolean {
  if (!email) return false;
  const allow = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return allow.length === 0 || allow.includes(email.toLowerCase());
}

export async function removeUnusedFeatureAction(
  flagKey: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAdmin(user.email)) {
    return { ok: false, error: "Forbidden" };
  }

  const admin = createAdminClient();
  const { error } = await admin.from("feature_flags").upsert({
    key: flagKey,
    enabled: false,
    rollout_pct: 0,
    user_allowlist: [],
    updated_at: new Date().toISOString(),
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin/cost");
  revalidatePath("/admin/flags");
  return { ok: true };
}
