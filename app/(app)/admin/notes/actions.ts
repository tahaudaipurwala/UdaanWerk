"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const NoteSchema = z.object({
  userId: z.string().uuid().optional().nullable(),
  route: z.string().trim().min(1),
  frictionPoint: z.string().trim().min(2),
  verbatimQuote: z.string().trim().min(2),
  severity: z.enum(["blocker", "friction", "nit"]),
});

export async function createSessionNoteAction(input: {
  userId?: string | null;
  route: string;
  frictionPoint: string;
  verbatimQuote: string;
  severity: "blocker" | "friction" | "nit";
}): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const parsed = NoteSchema.safeParse({
    userId: input.userId || null,
    route: input.route,
    frictionPoint: input.frictionPoint,
    verbatimQuote: input.verbatimQuote,
    severity: input.severity,
  });
  if (!parsed.success) {
    return { success: false, error: "All fields are required." };
  }

  const admin = createAdminClient();
  const { error } = await admin.from("session_notes").insert({
    user_id: parsed.data.userId ?? null,
    observer_email: user.email ?? "admin",
    route: parsed.data.route,
    friction_point: parsed.data.frictionPoint,
    verbatim_quote: parsed.data.verbatimQuote,
    severity: parsed.data.severity,
  });

  if (error) return { success: false, error: error.message };
  revalidatePath("/admin/notes");
  return { success: true };
}
