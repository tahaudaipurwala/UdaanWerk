import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { assembleMasterProfile } from "@/lib/assembler";
import { runGenerationPipeline } from "@/lib/pipeline/runner";
import { RegionModeSchema } from "@/lib/pipeline/schemas";
import { deterministicJobPrePass } from "@/lib/pipeline/analyst";
import { checkGenerationQuota, resolveEffectivePlan } from "@/lib/billing/limits";
import { estimateCostUsd } from "@/lib/billing/costs";
import type { PlanId } from "@/lib/billing/plans";
import { checkTokenBudget } from "@/lib/ai/router";
import { createSupabaseLlmCache, getUserMonthlyTokenUsage } from "@/lib/ai/cache-store";
import type { Json } from "@/lib/supabase/database.types";

const RequestSchema = z.object({
  jdText: z.string().min(40, "Job description must be at least 40 characters.").max(20_000),
  templateId: z.string().min(1).default("plain_ats"),
  regionMode: RegionModeSchema.default("us_uk"),
  locale: z.string().default("en-US"),
});

function toScoreBucket(score: number): string {
  if (score >= 90) return "90-100";
  if (score >= 75) return "75-89";
  if (score >= 60) return "60-74";
  return "0-59";
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const { jdText, templateId, regionMode, locale } = parsed.data;

  // Enforce Free-tier monthly quota & router-level token budget
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);

  const [countRes, subRes, profileCacheRes, usedTokensThisMonth] = await Promise.all([
    supabase
      .from("generations")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("created_at", monthStart.toISOString()),
    supabase.from("subscriptions").select("plan, status, current_period_end").eq("user_id", user.id).maybeSingle(),
    supabase.from("profiles").select("cache_opted_in").eq("id", user.id).maybeSingle(),
    getUserMonthlyTokenUsage(user.id),
  ]);

  const effectivePlan = subRes.data
    ? resolveEffectivePlan({
        plan: subRes.data.plan as PlanId,
        status: subRes.data.status,
        current_period_end: subRes.data.current_period_end,
      }).effectivePlan
    : "free";

  const quota = checkGenerationQuota(effectivePlan, countRes.count ?? 0);
  if (!quota.allowed) {
    return NextResponse.json(
      { error: `Free-tier monthly limit reached (${quota.limit} generations/month).` },
      { status: 429 }
    );
  }

  const budget = checkTokenBudget(effectivePlan, usedTokensThisMonth);
  if (budget.exhausted) {
    return NextResponse.json(
      {
        error: `Free-tier monthly token budget reached (${budget.usedTokens}/${budget.budgetTokens} tokens). Upgrade or wait until next month.`,
      },
      { status: 429 }
    );
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (event: string, data: unknown) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
        );
      };

      try {
        const [masterProfile, sourcesRes, credsRes, achsRes, picksRes] =
          await Promise.all([
            assembleMasterProfile(user.id),
            supabase
              .from("sources")
              .select("id, kind")
              .eq("user_id", user.id),
            supabase
              .from("credentials")
              .select("id")
              .eq("user_id", user.id)
              .in("verification_status", ["self_attested", "verified"]),
            supabase
              .from("achievements")
              .select("id")
              .eq("user_id", user.id),
            supabase
              .from("resume_picks")
              .select("credential_id")
              .eq("user_id", user.id),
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
        const preferredCredentialIds = (picksRes.data ?? []).map(
          (p) => p.credential_id
        );

        // Insert job + generation rows
        const { data: jobRow, error: jobErr } = await supabase
          .from("jobs")
          .insert({
            user_id: user.id,
            jd_text: jdText,
            locale,
          })
          .select("id")
          .single();

        if (jobErr || !jobRow) {
          throw new Error(jobErr?.message ?? "Failed to create job record.");
        }

        const { data: genRow, error: genErr } = await supabase
          .from("generations")
          .insert({
            user_id: user.id,
            job_id: jobRow.id,
            template_id: templateId,
            status: "running",
          })
          .select("id")
          .single();

        if (genErr || !genRow) {
          throw new Error(genErr?.message ?? "Failed to create generation record.");
        }

        const preSignals = deterministicJobPrePass(jdText);
        const { data: signalRows } = await supabase
          .from("evidence_signals")
          .select("bullet_id, bullet_text, weight")
          .eq("user_id", user.id)
          .eq("role_family", preSignals.roleFamily);

        const result = await runGenerationPipeline({
          jdText,
          locale,
          regionMode,
          templateId,
          tier: effectivePlan === "free" ? "free" : "byok",
          plan: effectivePlan,
          usedTokensThisMonth,
          userOptedInToCache: Boolean(profileCacheRes.data?.cache_opted_in),
          cacheStore: createSupabaseLlmCache(),
          masterProfile,
          inventory,
          preferredCredentialIds,
          evidenceSignals: (signalRows ?? []).map((s) => ({
            bulletId: s.bullet_id,
            bulletText: s.bullet_text,
            weight: Number(s.weight),
          })),
          onProgress: (ev) => sendEvent("progress", ev),
        });

        await Promise.all([
          supabase
            .from("jobs")
            .update({
              title: result.jobSignals.title,
              parsed: result.jobSignals as unknown as Json,
            })
            .eq("id", jobRow.id),
          supabase
            .from("generations")
            .update({
              status: "complete",
              score: result.audit.atsScore,
              draft: result.draft as unknown as Json,
              provenance: result.draft.provenance as unknown as Json,
              model: result.tokenUsage.model,
              token_usage: result.tokenUsage as unknown as Json,
              cost_usd_estimate: estimateCostUsd(
                result.tokenUsage.provider,
                result.tokenUsage.inputTokens,
                result.tokenUsage.outputTokens
              ),
            })
            .eq("id", genRow.id),
        ]);

        // Anonymized analytics_events insert (zero user_id, zero free text)
        const admin = createAdminClient();
        await admin.from("analytics_events").insert({
          template_id: templateId,
          role_family: result.jobSignals.roleFamily,
          region_mode: regionMode,
          score_bucket: toScoreBucket(result.audit.atsScore),
          retry_reason: result.retryReason,
        });

        sendEvent("result", {
          generationId: genRow.id,
          jobSignals: result.jobSignals,
          draft: result.draft,
          audit: result.audit,
          tokenUsage: result.tokenUsage,
        });
      } catch (err) {
        sendEvent("error", {
          message: err instanceof Error ? err.message : "Generation failed.",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
