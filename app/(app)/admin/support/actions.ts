"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";

export async function createSupportThreadAction(formData: FormData): Promise<void> {
  const subject = String(formData.get("subject") ?? "").trim();
  const category = String(formData.get("category") ?? "other") as
    | "onboarding"
    | "output_quality"
    | "bug"
    | "feature_request"
    | "billing"
    | "other";
  const body = String(formData.get("body") ?? "").trim();
  const userId = String(formData.get("userId") ?? "").trim() || null;

  if (!subject || !body) return;

  const admin = createAdminClient();
  const { data: thread } = await admin
    .from("support_threads")
    .insert({
      user_id: userId,
      subject,
      category,
      status: "open",
    })
    .select("id")
    .single();

  if (thread) {
    await admin.from("support_messages").insert({
      thread_id: thread.id,
      direction: "inbound",
      body,
    });
  }

  revalidatePath("/admin/support");
  revalidatePath("/admin");
}
