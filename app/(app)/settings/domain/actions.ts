"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { verifyCustomDomainCname } from "@/lib/platform/domain";

export async function saveCustomDomain(input: {
  domain: string;
  slug: string;
}): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const cleanDomain = input.domain.trim().toLowerCase();
  const cleanSlug = input.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
  if (!cleanDomain.includes(".") || !cleanSlug) {
    return { success: false, error: "Valid domain and slug are required." };
  }

  const { error } = await supabase.from("custom_domains").insert({
    user_id: user.id,
    domain: cleanDomain,
    slug: cleanSlug,
    verification_token: randomBytes(12).toString("hex"),
  });

  if (error) return { success: false, error: error.message };
  revalidatePath("/settings/domain");
  return { success: true };
}

export async function verifyCustomDomain(domainId: string): Promise<{
  success: boolean;
  verified: boolean;
  reason?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, verified: false, reason: "Not authenticated." };

  const { data: row } = await supabase
    .from("custom_domains")
    .select("id, domain")
    .eq("id", domainId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!row) return { success: false, verified: false, reason: "Domain not found." };

  const result = await verifyCustomDomainCname(row.domain);
  if (result.verified) {
    await supabase
      .from("custom_domains")
      .update({ verified: true, verified_at: new Date().toISOString() })
      .eq("id", row.id);
  }

  revalidatePath("/settings/domain");
  return { success: true, verified: result.verified, reason: result.reason };
}
