"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";

export async function updateFeedbackItemAction(input: {
  ids: string[];
  category?: string;
  countTowardM11?: boolean;
}): Promise<void> {
  if (input.ids.length === 0) return;
  const admin = createAdminClient();
  const patch: { category?: string; count_toward_m11?: boolean } = {};
  if (input.category !== undefined) patch.category = input.category;
  if (input.countTowardM11 !== undefined) {
    patch.count_toward_m11 = input.countTowardM11;
  }

  await admin.from("feedback").update(patch).in("id", input.ids);
  revalidatePath("/admin/feedback");
}
