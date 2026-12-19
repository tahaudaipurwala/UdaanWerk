import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { assembleMasterProfile } from "@/lib/assembler";
import { checkRateLimit, hashApiToken } from "@/lib/platform/api-v1";

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization") ?? "";
  const rawToken = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  if (!rawToken) {
    return NextResponse.json({ error: "Missing Bearer token" }, { status: 401 });
  }

  const tokenHash = hashApiToken(rawToken);
  const rate = checkRateLimit(`v1:${tokenHash}`, 60, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded (60 req/min)" }, { status: 429 });
  }

  const admin = createAdminClient();
  const { data: tokenRow } = await admin
    .from("api_tokens")
    .select("user_id, revoked_at")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (!tokenRow || tokenRow.revoked_at) {
    return NextResponse.json({ error: "Invalid or revoked token" }, { status: 401 });
  }

  const profile = await assembleMasterProfile(tokenRow.user_id);
  return NextResponse.json(profile);
}
