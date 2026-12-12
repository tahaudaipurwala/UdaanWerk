"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const SaveNoteSchema = z.object({
  generationId: z.string().uuid(),
  questionId: z.string().min(1),
  notes: z.string().max(4000),
});

export async function savePracticeNote(input: {
  generationId: string;
  questionId: string;
  notes: string;
}): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const parsed = SaveNoteSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: "Invalid note." };

  const { error } = await supabase
    .from("interview_practice_notes")
    .upsert(
      {
        user_id: user.id,
        generation_id: parsed.data.generationId,
        question_id: parsed.data.questionId,
        notes: parsed.data.notes,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,generation_id,question_id" }
    );

  if (error) return { success: false, error: error.message };

  revalidatePath(`/generate/${parsed.data.generationId}/interview`);
  return { success: true };
}
