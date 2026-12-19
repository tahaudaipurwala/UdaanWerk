import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { assembleMasterProfile } from "@/lib/assembler";
import { runGenerationPipeline } from "@/lib/pipeline/runner";
import { RegionModeSchema } from "@/lib/pipeline/schemas";
import {
  checkRateLimit,
  hashApiToken,
  signWebhookPayload,
} from "@/lib/platform/api-v1";
import type { Json } from "@/lib/supabase/database.types";

const BodySchema = z.object({
  jdText: z.string().min(40).max(20_000),
  templateId: z.string().min(1).default("plain-ats"),
  regionMode: RegionModeSchema.default("us_uk"),
});

export async function POST(request: Request) {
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

  const parsed = BodySchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const userId = tokenRow.user_id;
  const [masterProfile, sourcesRes, credsRes, achsRes] = await Promise.all([
    assembleMasterProfile(userId),
    admin.from("sources").select("id, kind").eq("user_id", userId),
    admin.from("credentials").select("id").eq("user_id", userId),
    admin.from("achievements").select("id").eq("user_id", userId),
  ]);

  const sources = sourcesRes.data ?? [];
  const inventory = {
    sourceIdsByKind: {
      github: sources.find((s) => s.kind === "github")?.id,
      linkedin_pdf: sources.find((s) => s.kind === "linkedin_pdf")?.id,
    },
    credentialIds: (credsRes.data ?? []).map((c) => c.id),
    achievementIds: (achsRes.data ?? []).map((a) => a.id),
  };

  const result = await runGenerationPipeline({
    jdText: parsed.data.jdText,
    locale: "en-US",
    regionMode: parsed.data.regionMode,
    templateId: parsed.data.templateId,
    tier: "free",
    masterProfile,
    inventory,
  });

  const { data: jobRow } = await admin
    .from("jobs")
    .insert({ user_id: userId, title: result.jobSignals.title, jd_text: parsed.data.jdText })
    .select("id")
    .single();

  const { data: genRow } = await admin
    .from("generations")
    .insert({
      user_id: userId,
      job_id: jobRow!.id,
      template_id: parsed.data.templateId,
      status: "complete",
      score: result.audit.atsScore,
      draft: result.draft as unknown as Json,
      provenance: result.draft.provenance as unknown as Json,
      model: result.tokenUsage.model,
      token_usage: result.tokenUsage as unknown as Json,
    })
    .select("id")
    .single();

  // Fire HMAC-signed webhooks
  const { data: hooks } = await admin
    .from("webhook_endpoints")
    .select("url, secret_hash")
    .eq("user_id", userId)
    .eq("active", true);

  const webhookPayload = JSON.stringify({
    event: "generation.completed",
    generationId: genRow?.id,
    atsScore: result.audit.atsScore,
  });

  await Promise.allSettled(
    (hooks ?? []).map((h) =>
      fetch(h.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-UdaanWerk-Signature": signWebhookPayload(webhookPayload, h.secret_hash),
        },
        body: webhookPayload,
        signal: AbortSignal.timeout(5000),
      })
    )
  );

  return NextResponse.json(
    {
      generationId: genRow?.id,
      atsScore: result.audit.atsScore,
      draft: result.draft,
    },
    { status: 201 }
  );
}
