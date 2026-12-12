"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const AcceptBulletSchema = z.object({
  text: z.string().trim().min(10, "Bullet text must be at least 10 characters.").max(500),
  signalKey: z.string().min(1),
});

export async function acceptConversationBullet(input: {
  text: string;
  signalKey: string;
}): Promise<{ success: boolean; id?: string; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const parsed = AcceptBulletSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid bullet." };
  }

  // Record source provenance with verified_by: 'user_conversation'
  const { data: sourceRow } = await supabase
    .from("sources")
    .insert({
      user_id: user.id,
      kind: "achievement",
      label: `Conversation · ${parsed.data.signalKey}`,
      payload: { verified_by: "user_conversation", signalKey: parsed.data.signalKey },
      verified_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  const { data: achRow, error } = await supabase
    .from("achievements")
    .insert({
      user_id: user.id,
      occurred_on: new Date().toISOString().slice(0, 10),
      raw_text: parsed.data.text,
      tags: ["user_conversation", parsed.data.signalKey],
      evidence_source_id: sourceRow?.id ?? null,
    })
    .select("id")
    .single();

  if (error) return { success: false, error: error.message };

  revalidatePath("/profile");
  revalidatePath("/profile/journal");
  revalidatePath("/profile/skills");
  return { success: true, id: achRow.id };
}
