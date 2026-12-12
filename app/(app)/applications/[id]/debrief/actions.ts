"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  computeEvidenceSignalUpdates,
  DebriefNotesSchema,
  type EvidenceSignalRow,
} from "@/lib/pipeline/debrief";
import type { Json } from "@/lib/supabase/database.types";

export async function saveApplicationDebrief(input: {
  applicationId: string;
  roleFamily: string;
  questionsAsked: string[];
  resonatedBulletIds: string[];
  fellFlatBulletIds: string[];
  summaryNotes: string;
  bulletTexts: Record<string, string>;
}): Promise<{ success: boolean; updates?: EvidenceSignalRow[]; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const parsed = DebriefNotesSchema.safeParse({
    questionsAsked: input.questionsAsked,
    probedBulletIds: [
      ...new Set([...input.resonatedBulletIds, ...input.fellFlatBulletIds]),
    ],
    resonatedBulletIds: input.resonatedBulletIds,
    fellFlatBulletIds: input.fellFlatBulletIds,
    summaryNotes: input.summaryNotes,
  });

  if (!parsed.success) {
    return { success: false, error: "Invalid debrief input." };
  }

  await supabase
    .from("applications")
    .update({
      debrief_notes: parsed.data as unknown as Json,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.applicationId)
    .eq("user_id", user.id);

  const bulletLookup = new Map(Object.entries(input.bulletTexts));
  const updates = computeEvidenceSignalUpdates(parsed.data, bulletLookup);

  for (const row of updates) {
    const { data: existing } = await supabase
      .from("evidence_signals")
      .select("id, weight, resonated_count, fell_flat_count")
      .eq("user_id", user.id)
      .eq("role_family", input.roleFamily)
      .eq("bullet_id", row.bulletId)
      .maybeSingle();

    if (existing) {
      await supabase
        .from("evidence_signals")
        .update({
          bullet_text: row.bulletText,
          weight: Number(existing.weight) + row.weight,
          resonated_count: existing.resonated_count + row.resonatedCount,
          fell_flat_count: existing.fell_flat_count + row.fellFlatCount,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id);
    } else {
      await supabase.from("evidence_signals").insert({
        user_id: user.id,
        role_family: input.roleFamily,
        bullet_id: row.bulletId,
        bullet_text: row.bulletText,
        weight: row.weight,
        resonated_count: row.resonatedCount,
        fell_flat_count: row.fellFlatCount,
      });
    }
  }

  revalidatePath(`/applications/${input.applicationId}/debrief`);
  revalidatePath("/applications");
  return { success: true, updates };
}
