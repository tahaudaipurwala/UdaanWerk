import {
  routedGenerate,
  type LlmCacheStore,
  type LlmProvider,
} from "@/lib/ai/router";
import { estimateCostUsd } from "@/lib/billing/costs";
import type { PlanId } from "@/lib/billing/plans";
import type { JSONResume } from "@/lib/assembler/types";
import { deterministicJobPrePass, hasConflictingSignals, runJobSignalAnalyst } from "./analyst";
import { runAuditor, type SemanticAuditFn } from "./auditor";
import { getIndustryContext } from "./industry";
import { buildCorrectionInstructions, selectBestDraft, type ScoredDraft } from "./retry";
import {
  TokenUsageSchema,
  type AuditReport,
  type DraftResume,
  type JobSignalOutput,
  type RegionMode,
  type TokenUsage,
} from "./schemas";
import { synthesizeProfile, type SourceInventory } from "./synthesizer";
import { runResumeWriter, type WriterLlmFn } from "./writer";
import { applyEvidenceSignalsToDraft } from "./debrief";

export type PipelineStage =
  | "analyst"
  | "industry"
  | "synthesizer"
  | "writing"
  | "auditing"
  | "retrying"
  | "complete";

export interface PipelineProgressEvent {
  stage: PipelineStage;
  message: string;
  attempt?: number;
}

export interface RunPipelineOptions {
  jdText: string;
  locale: string;
  regionMode: RegionMode;
  templateId: string;
  tier: "free" | "byok";
  masterProfile: JSONResume;
  inventory: SourceInventory;
  preferredCredentialIds?: string[];
  provider?: LlmProvider;
  model?: string;
  plan?: PlanId;
  usedTokensThisMonth?: number;
  userOptedInToCache?: boolean;
  cacheStore?: LlmCacheStore;
  analystLlmFn?: (prePass: JobSignalOutput, jdText: string) => Promise<JobSignalOutput>;
  writerLlmFn?: WriterLlmFn;
  semanticAuditFn?: SemanticAuditFn;
  evidenceSignals?: Array<{ bulletId: string; bulletText: string; weight: number }>;
  onProgress?: (event: PipelineProgressEvent) => void;
}

export interface PipelineResult {
  jobSignals: JobSignalOutput;
  draft: DraftResume;
  audit: AuditReport;
  tokenUsage: TokenUsage;
  attempts: number;
  retryReason: string | null;
}

export async function runGenerationPipeline(
  options: RunPipelineOptions
): Promise<PipelineResult> {
  const {
    jdText,
    locale,
    regionMode,
    templateId,
    tier,
    masterProfile,
    inventory,
    preferredCredentialIds,
    provider = "system",
    model = "deterministic-v1",
    plan = "free",
    usedTokensThisMonth = 0,
    userOptedInToCache = false,
    cacheStore,
    analystLlmFn,
    writerLlmFn,
    semanticAuditFn,
    onProgress,
  } = options;

  const MAX_TOTAL_LLM_CALLS = 5;
  let totalLlmCalls = 0;
  let cacheHits = 0;
  let cacheSavedTokens = 0;
  const stageBreakdown: Array<{
    stage: "analyst" | "writer" | "auditor";
    model: string;
    inputTokens: number;
    outputTokens: number;
    cacheHit: boolean;
    costUsd: number;
  }> = [];

  // 1. JobSignalAnalyst (deterministic first; LLM only on conflicting signals)
  onProgress?.({ stage: "analyst", message: "Analyzing job description signals…" });
  const preAnalyst = deterministicJobPrePass(jdText);
  let jobSignals: JobSignalOutput;
  if (tier === "byok" && analystLlmFn && hasConflictingSignals(preAnalyst, jdText)) {
    const routedAnalyst = await routedGenerate({
      stage: "analyst",
      provider,
      prompt: `analyst:${locale}:${jdText}`,
      plan,
      usedTokensThisMonth,
      containsUserSpecificData: false, // JD text only
      userOptedInToCache,
      cacheStore,
      executeFn: async () => {
        const res = await analystLlmFn(preAnalyst, jdText);
        return { response: res, inputTokens: 200, outputTokens: 120 };
      },
    });
    jobSignals = routedAnalyst.response;
    if (routedAnalyst.cacheHit) {
      cacheHits += 1;
      cacheSavedTokens += routedAnalyst.savedTokensIn + routedAnalyst.savedTokensOut;
    } else {
      totalLlmCalls += 1;
    }
    stageBreakdown.push({
      stage: "analyst",
      model: routedAnalyst.model,
      inputTokens: routedAnalyst.inputTokens,
      outputTokens: routedAnalyst.outputTokens,
      cacheHit: routedAnalyst.cacheHit,
      costUsd: estimateCostUsd(provider, routedAnalyst.inputTokens, routedAnalyst.outputTokens),
    });
  } else {
    jobSignals = await runJobSignalAnalyst(jdText, locale, undefined);
  }

  // 2. IndustryContext
  onProgress?.({ stage: "industry", message: "Loading industry benchmarks…" });
  const industryCtx = getIndustryContext(jobSignals.roleFamily, regionMode);

  // 3. ProfileSynthesizer
  onProgress?.({ stage: "synthesizer", message: "Synthesizing verified proof of work…" });
  const synthesized = synthesizeProfile(
    masterProfile,
    jobSignals,
    inventory,
    preferredCredentialIds
  );

  // Build validSourceIds set for Auditor provenance resolution
  const validSourceIds = new Set<string>([
    ...(inventory.sourceIdsByKind.github ? [inventory.sourceIdsByKind.github] : []),
    ...(inventory.sourceIdsByKind.linkedin_pdf ? [inventory.sourceIdsByKind.linkedin_pdf] : []),
    ...inventory.credentialIds,
    ...inventory.achievementIds,
    "master:work",
    "master:projects",
  ]);

  const maxWriteCalls = tier === "byok" ? 3 : 1;
  const maxAuditLlmCalls = tier === "byok" ? 2 : 0;

  let writingCalls = 0;
  let auditingCalls = 0;
  let inputTokens = 0;
  let outputTokens = 0;
  let retryReason: string | null = null;
  let corrections = undefined;
  const candidates: ScoredDraft[] = [];

  for (let attempt = 1; attempt <= maxWriteCalls; attempt++) {
    if (writerLlmFn && totalLlmCalls >= MAX_TOTAL_LLM_CALLS) {
      break;
    }
    onProgress?.({
      stage: "writing",
      message: attempt === 1 ? "Drafting tailored resume…" : `Rewriting (Retry ${attempt - 1})…`,
      attempt,
    });

    writingCalls += 1;
    const routedWriterFn: WriterLlmFn | undefined = writerLlmFn
      ? async (systemPrompt, userPayload) => {
          const routed = await routedGenerate({
            stage: "writer",
            provider,
            explicitModel: model !== "deterministic-v1" ? model : undefined,
            prompt: `${systemPrompt}\n${userPayload}`,
            plan,
            usedTokensThisMonth: usedTokensThisMonth + inputTokens + outputTokens,
            containsUserSpecificData: true,
            userOptedInToCache,
            cacheStore,
            executeFn: async () => {
              const res = await writerLlmFn(systemPrompt, userPayload);
              return {
                response: res.draft,
                inputTokens: res.inputTokens,
                outputTokens: res.outputTokens,
              };
            },
          });
          if (routed.cacheHit) {
            cacheHits += 1;
            cacheSavedTokens += routed.savedTokensIn + routed.savedTokensOut;
          } else {
            totalLlmCalls += 1;
          }
          stageBreakdown.push({
            stage: "writer",
            model: routed.model,
            inputTokens: routed.inputTokens,
            outputTokens: routed.outputTokens,
            cacheHit: routed.cacheHit,
            costUsd: estimateCostUsd(provider, routed.inputTokens, routed.outputTokens),
          });
          return {
            draft: routed.response,
            inputTokens: routed.inputTokens,
            outputTokens: routed.outputTokens,
          };
        }
      : undefined;

    const writeRes = await runResumeWriter(
      {
        synthesized,
        jobSignals,
        industryCtx,
        templateId,
        regionMode,
        corrections,
      },
      routedWriterFn
    );
    inputTokens += writeRes.inputTokens;
    outputTokens += writeRes.outputTokens;

    onProgress?.({ stage: "auditing", message: "Auditing ATS score and provenance…", attempt });

    const useSemanticAudit =
      tier === "byok" &&
      Boolean(semanticAuditFn) &&
      auditingCalls < maxAuditLlmCalls &&
      totalLlmCalls < MAX_TOTAL_LLM_CALLS;
    if (useSemanticAudit) auditingCalls += 1;

    const routedAuditFn: SemanticAuditFn | undefined =
      useSemanticAudit && semanticAuditFn
        ? async (draftArg, signalsArg) => {
            const routed = await routedGenerate({
              stage: "auditor",
              provider,
              prompt: `audit:${JSON.stringify(draftArg.work)}:${JSON.stringify(signalsArg.keywords)}`,
              plan,
              usedTokensThisMonth: usedTokensThisMonth + inputTokens + outputTokens,
              containsUserSpecificData: true,
              userOptedInToCache,
              cacheStore,
              executeFn: async () => {
                const res = await semanticAuditFn(draftArg, signalsArg);
                return {
                  response: res.unsupportedClaims,
                  inputTokens: res.inputTokens,
                  outputTokens: res.outputTokens,
                };
              },
            });
            if (routed.cacheHit) {
              cacheHits += 1;
              cacheSavedTokens += routed.savedTokensIn + routed.savedTokensOut;
            } else {
              totalLlmCalls += 1;
            }
            stageBreakdown.push({
              stage: "auditor",
              model: routed.model,
              inputTokens: routed.inputTokens,
              outputTokens: routed.outputTokens,
              cacheHit: routed.cacheHit,
              costUsd: estimateCostUsd(provider, routed.inputTokens, routed.outputTokens),
            });
            return {
              unsupportedClaims: routed.response,
              inputTokens: routed.inputTokens,
              outputTokens: routed.outputTokens,
            };
          }
        : undefined;

    const auditRes = await runAuditor(
      writeRes.draft,
      jobSignals,
      industryCtx,
      regionMode,
      validSourceIds,
      routedAuditFn
    );
    inputTokens += auditRes.inputTokens;
    outputTokens += auditRes.outputTokens;

    candidates.push({
      draft: auditRes.auditedDraft,
      audit: auditRes.report,
    });

    if (auditRes.report.pass || attempt >= maxWriteCalls) {
      break;
    }

    retryReason =
      auditRes.report.unsupportedClaims.length > 0
        ? "unsupported_claims"
        : auditRes.report.cliches.length > 0
          ? "cliches"
          : "low_ats_score";

    onProgress?.({
      stage: "retrying",
      message: `Retry ${attempt}: addressing ${retryReason.replace("_", " ")}…`,
      attempt,
    });
    corrections = buildCorrectionInstructions(auditRes.report, attempt);
  }

  const best = selectBestDraft(candidates);
  const finalDraft = options.evidenceSignals?.length
    ? applyEvidenceSignalsToDraft(best.draft, options.evidenceSignals)
    : best.draft;

  const tokenUsage = TokenUsageSchema.parse({
    provider,
    model,
    inputTokens,
    outputTokens,
    writingCalls,
    auditingCalls,
    totalLlmCalls: Math.min(5, totalLlmCalls),
    cacheHits,
    cacheSavedTokens,
    stageBreakdown,
  });

  onProgress?.({ stage: "complete", message: "Generation complete." });

  return {
    jobSignals,
    draft: finalDraft,
    audit: best.audit,
    tokenUsage,
    attempts: writingCalls,
    retryReason,
  };
}
