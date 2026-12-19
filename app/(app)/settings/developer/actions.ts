"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { hashApiToken } from "@/lib/platform/api-v1";

export async function createApiToken(name: string): Promise<{
  success: boolean;
  rawToken?: string;
  error?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const cleanName = name.trim();
  if (!cleanName) return { success: false, error: "Token name required." };

  const rawToken = `uw_${randomBytes(24).toString("hex")}`;
  const tokenHash = hashApiToken(rawToken);
  const tokenPrefix = rawToken.slice(0, 10);

  const { error } = await supabase.from("api_tokens").insert({
    user_id: user.id,
    name: cleanName,
    token_hash: tokenHash,
    token_prefix: tokenPrefix,
  });

  if (error) return { success: false, error: error.message };
  revalidatePath("/settings/developer");
  return { success: true, rawToken };
}

export async function revokeApiToken(tokenId: string): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from("api_tokens")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", tokenId)
    .eq("user_id", user.id);

  revalidatePath("/settings/developer");
}

export async function saveWebhookEndpoint(url: string): Promise<{
  success: boolean;
  secret?: string;
  error?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  try {
    new URL(url);
  } catch {
    return { success: false, error: "Invalid webhook URL." };
  }

  const secret = `whsec_${randomBytes(20).toString("hex")}`;
  const { error } = await supabase.from("webhook_endpoints").insert({
    user_id: user.id,
    url: url.trim(),
    secret_hash: secret,
    active: true,
  });

  if (error) return { success: false, error: error.message };
  revalidatePath("/settings/developer");
  return { success: true, secret };
}
