"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { enforceSeatLimit, parseCsvImportRows } from "@/lib/platform/org";

export async function createOrganization(formData: FormData): Promise<{
  success: boolean;
  error?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2) return { success: false, error: "Organization name required." };

  const admin = createAdminClient();
  const { data: org, error } = await admin
    .from("organizations")
    .insert({ name, plan: "campus", seat_limit: 500 })
    .select("id")
    .single();

  if (error || !org) return { success: false, error: error?.message ?? "Failed." };

  await admin.from("org_members").insert({
    org_id: org.id,
    user_id: user.id,
    email: user.email ?? `${user.id}@local.invalid`,
    display_name: user.email ?? "Org Owner",
    role: "owner",
  });

  revalidatePath("/org");
  return { success: true };
}

const CommentSchema = z.object({
  orgId: z.string().uuid(),
  generationId: z.string().uuid(),
  memberUserId: z.string().uuid(),
  comment: z.string().trim().min(2).max(1000),
});

export async function postReviewComment(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const parsed = CommentSchema.safeParse({
    orgId: formData.get("orgId"),
    generationId: formData.get("generationId"),
    memberUserId: formData.get("memberUserId"),
    comment: formData.get("comment"),
  });
  if (!parsed.success) return;

  await supabase.from("review_comments").insert({
    org_id: parsed.data.orgId,
    generation_id: parsed.data.generationId,
    author_user_id: user.id,
    member_user_id: parsed.data.memberUserId,
    comment: parsed.data.comment,
  });

  revalidatePath("/org");
}

export async function commitBulkCsvImport(input: {
  orgId: string;
  csvText: string;
}): Promise<{ success: boolean; importedCount?: number; errors?: string[] }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, errors: ["Not authenticated."] };

  const { rows, errors } = parseCsvImportRows(input.csvText);
  if (errors.length > 0 && rows.length === 0) {
    return { success: false, errors };
  }

  const [{ data: org }, { count: currentSeats }] = await Promise.all([
    supabase.from("organizations").select("seat_limit").eq("id", input.orgId).maybeSingle(),
    supabase
      .from("org_members")
      .select("id", { count: "exact", head: true })
      .eq("org_id", input.orgId),
  ]);

  const seatCheck = enforceSeatLimit(
    currentSeats ?? 0,
    rows.length,
    org?.seat_limit ?? 50
  );
  if (!seatCheck.allowed) {
    return {
      success: false,
      errors: [`Seat limit exceeded (${seatCheck.remaining} seats remaining).`],
    };
  }

  for (const row of rows) {
    await supabase.from("org_members").upsert(
      {
        org_id: input.orgId,
        email: row.email,
        display_name: row.name,
        role: "member",
        target_role_family: row.role_family,
      },
      { onConflict: "org_id,email" }
    );
  }

  revalidatePath("/org");
  revalidatePath("/org/import");
  return { success: true, importedCount: rows.length, errors };
}
