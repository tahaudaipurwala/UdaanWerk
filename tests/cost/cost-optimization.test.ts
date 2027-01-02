import { describe, it, expect } from "vitest";
import {
  checkTokenBudget,
  createInMemoryLlmCache,
  FREE_MONTHLY_TOKEN_BUDGET,
  resolveStageModel,
  routedGenerate,
  TokenBudgetExceededError,
} from "@/lib/ai/router";
import { computeCostDashboardData } from "@/lib/admin/cost-dashboard";
import { runGenerationPipeline } from "@/lib/pipeline/runner";
import { runJobSignalAnalyst } from "@/lib/pipeline/analyst";
import type { JSONResume } from "@/lib/assembler/types";

const FIXTURE_PROFILE: JSONResume = {
  basics: {
    name: "Aarav Mehta",
    label: "Backend Engineer",
    email: "aarav@example.com",
    phone: "+91-9000000000",
    url: "https://github.com/aarav",
    summary: "Backend engineer building distributed systems in Go and TypeScript.",
    location: { address: "", postalCode: "560001", city: "Bengaluru", countryCode: "IN", region: "KA" },
    profiles: [],
  },
  work: [
    {
      name: "Vertex Labs",
      position: "Backend Engineer",
      startDate: "2023-01",
      endDate: "Present",
      summary: "Built TypeScript and PostgreSQL APIs handling 10k req/s.",
      highlights: ["Reduced p99 latency by 35% using Redis caching"],
      url: "",
    },
  ],
  projects: [
    {
      name: "fast-queue",
      description: "Distributed job queue in Go and Redis with 450 stars",
      highlights: ["Processed 1M+ jobs/day in benchmark"],
      keywords: ["go", "redis", "postgresql", "typescript"],
      startDate: "2024-02",
      endDate: "2024-08",
      url: "https://github.com/aarav/fast-queue",
      roles: ["Author"],
      entity: "Personal",
      type: "application",
    },
  ],
  education: [
    {
      institution: "NIT Surathkal",
      area: "Computer Science",
      studyType: "B.Tech",
      startDate: "2019-07",
      endDate: "2023-05",
      score: "8.9 CGPA",
      url: "",
      courses: [],
    },
  ],
  skills: [{ name: "Backend", level: "Senior", keywords: ["TypeScript", "PostgreSQL", "Redis", "Go"] }],
  certificates: [],
  volunteer: [],
  awards: [],
  publications: [],
  languages: [],
  interests: [],
  references: [],
  meta: {
    canonical: "",
    version: "1.0.0",
    lastModified: "2026-01-01T00:00:00.000Z",
    udaanwerk: { assembledAt: "2026-01-01T00:00:00.000Z", schemaVersion: 1 },
  },
};

const FIXTURE_JD = `
Backend Engineer
We are looking for a Backend Engineer experienced with TypeScript, PostgreSQL, Redis, and Go.
- Build scalable REST APIs and background job queues.
- Improve latency and database query performance.
`;

describe("Cost Optimization & Semantic Caching", () => {
  it("produces identical output with and without cache and reports cache hit rate", async () => {
    const cache = createInMemoryLlmCache();
    let providerExecutions = 0;

    const writerFn = async () => {
      providerExecutions += 1;
      const base = await runGenerationPipeline({
        jdText: FIXTURE_JD,
        locale: "en-US",
        regionMode: "us_uk",
        templateId: "plain_ats",
        tier: "free",
        masterProfile: FIXTURE_PROFILE,
        inventory: {
          sourceIdsByKind: { github: "src-gh", linkedin_pdf: "src-li" },
          credentialIds: [],
          achievementIds: [],
        },
      });
      return { draft: base.draft, inputTokens: 800, outputTokens: 400 };
    };

    const first = await runGenerationPipeline({
      jdText: FIXTURE_JD,
      locale: "en-US",
      regionMode: "us_uk",
      templateId: "plain_ats",
      tier: "byok",
      provider: "openai",
      plan: "pro",
      userOptedInToCache: true,
      cacheStore: cache,
      masterProfile: FIXTURE_PROFILE,
      inventory: {
        sourceIdsByKind: { github: "src-gh", linkedin_pdf: "src-li" },
        credentialIds: [],
        achievementIds: [],
      },
      writerLlmFn: writerFn,
    });

    const second = await runGenerationPipeline({
      jdText: FIXTURE_JD,
      locale: "en-US",
      regionMode: "us_uk",
      templateId: "plain_ats",
      tier: "byok",
      provider: "openai",
      plan: "pro",
      userOptedInToCache: true,
      cacheStore: cache,
      masterProfile: FIXTURE_PROFILE,
      inventory: {
        sourceIdsByKind: { github: "src-gh", linkedin_pdf: "src-li" },
        credentialIds: [],
        achievementIds: [],
      },
      writerLlmFn: writerFn,
    });

    expect(providerExecutions).toBe(1);
    expect(second.draft).toEqual(first.draft);
    expect(second.audit.atsScore).toBe(first.audit.atsScore);
    expect(second.tokenUsage.cacheHits).toBeGreaterThanOrEqual(1);
    expect(second.tokenUsage.inputTokens).toBe(0);
    expect(second.tokenUsage.outputTokens).toBe(0);
  });

  it("skips analyst LLM when deterministic pass has no conflicting signals", async () => {
    let llmCalled = false;
    const signals = await runJobSignalAnalyst(FIXTURE_JD, "en-US", async (pre) => {
      llmCalled = true;
      return pre;
    });
    expect(llmCalled).toBe(false);
    expect(signals.roleFamily).toBe("backend_engineering");
  });

  it("uses cheaper models for analyst/auditor and keeps best model for writer", () => {
    expect(resolveStageModel("analyst", "openai").preferred).toBe("gpt-4o-mini");
    expect(resolveStageModel("auditor", "openai").preferred).toBe("gpt-4o-mini");
    expect(resolveStageModel("writer", "openai").preferred).toBe("gpt-4o");
  });

  it("enforces free-tier token budget at the router layer", async () => {
    const at80 = checkTokenBudget("free", Math.floor(FREE_MONTHLY_TOKEN_BUDGET * 0.85));
    expect(at80.warning80).toBe(true);
    expect(at80.exhausted).toBe(false);

    const at100 = checkTokenBudget("free", FREE_MONTHLY_TOKEN_BUDGET);
    expect(at100.exhausted).toBe(true);

    await expect(
      routedGenerate({
        stage: "writer",
        provider: "openai",
        prompt: "test prompt",
        plan: "free",
        usedTokensThisMonth: FREE_MONTHLY_TOKEN_BUDGET,
        containsUserSpecificData: true,
        executeFn: async () => ({ response: "ok", inputTokens: 100, outputTokens: 100 }),
      })
    ).rejects.toThrow(TokenBudgetExceededError);
  });

  it("caps total LLM calls per generation at <= 5", async () => {
    const res = await runGenerationPipeline({
      jdText: `${FIXTURE_JD}\nAlso requires React frontend and Kubernetes devops.`,
      locale: "en-US",
      regionMode: "us_uk",
      templateId: "plain_ats",
      tier: "byok",
      provider: "openai",
      plan: "pro",
      masterProfile: FIXTURE_PROFILE,
      inventory: {
        sourceIdsByKind: { github: "src-gh", linkedin_pdf: "src-li" },
        credentialIds: [],
        achievementIds: [],
      },
      analystLlmFn: async (pre) => pre,
      writerLlmFn: async () => {
        const base = await runGenerationPipeline({
          jdText: FIXTURE_JD,
          locale: "en-US",
          regionMode: "us_uk",
          templateId: "plain_ats",
          tier: "free",
          masterProfile: FIXTURE_PROFILE,
          inventory: {
            sourceIdsByKind: { github: "src-gh", linkedin_pdf: "src-li" },
            credentialIds: [],
            achievementIds: [],
          },
        });
        return {
          draft: { ...base.draft, basics: { ...base.draft.basics, summary: "team player" } }, // triggers retry
          inputTokens: 500,
          outputTokens: 300,
        };
      },
      semanticAuditFn: async () => ({
        unsupportedClaims: [],
        inputTokens: 150,
        outputTokens: 50,
      }),
    });

    expect(res.tokenUsage.totalLlmCalls).toBeLessThanOrEqual(5);
    expect(res.tokenUsage.writingCalls).toBeLessThanOrEqual(3);
    expect(res.tokenUsage.auditingCalls).toBeLessThanOrEqual(2);
  });

  it("computes per-stage cost, cache hit rate, 3-day 15% alert, and <2% unused features", () => {
    const now = new Date("2026-03-20T12:00:00.000Z");
    const day = 24 * 60 * 60 * 1000;

    const data = computeCostDashboardData({
      now,
      payingUserIds: new Set(["u1"]),
      monthlyPayingRevenueUsd: 12, // $0.40/day -> 15% is $0.06/day
      disabledFlagKeys: new Set(),
      generations: [
        {
          user_id: "u1",
          model: "gpt-4o",
          cost_usd_estimate: 0.12,
          created_at: now.toISOString(),
          token_usage: {
            inputTokens: 1000,
            outputTokens: 500,
            cacheHits: 1,
            stageBreakdown: [
              { stage: "analyst", model: "gpt-4o-mini", inputTokens: 0, outputTokens: 0, cacheHit: true, costUsd: 0 },
              { stage: "writer", model: "gpt-4o", inputTokens: 1000, outputTokens: 500, cacheHit: false, costUsd: 0.12 },
            ],
          },
        },
        {
          user_id: "u1",
          model: "gpt-4o",
          cost_usd_estimate: 0.10,
          created_at: new Date(now.getTime() - day).toISOString(),
          token_usage: {
            inputTokens: 800,
            outputTokens: 400,
            cacheHits: 0,
            stageBreakdown: [
              { stage: "writer", model: "gpt-4o", inputTokens: 800, outputTokens: 400, cacheHit: false, costUsd: 0.10 },
            ],
          },
        },
        {
          user_id: "u1",
          model: "gpt-4o",
          cost_usd_estimate: 0.09,
          created_at: new Date(now.getTime() - 2 * day).toISOString(),
          token_usage: {
            inputTokens: 700,
            outputTokens: 350,
            cacheHits: 0,
            stageBreakdown: [
              { stage: "auditor", model: "gpt-4o-mini", inputTokens: 700, outputTokens: 350, cacheHit: false, costUsd: 0.09 },
            ],
          },
        },
      ],
      funnelEvents: Array.from({ length: 60 }, (_, idx) => ({
        user_id: `act-${idx}`,
        step: "first_export",
      })),
    });

    const writerStage = data.perStage.find((s) => s.stage === "writer");
    const analystStage = data.perStage.find((s) => s.stage === "analyst");
    expect(writerStage?.costUsd).toBe(0.22);
    expect(analystStage?.cacheHitRatePct).toBe(100);
    expect(data.perUser[0]?.cacheHitRatePct).toBeGreaterThan(0);
    expect(data.threeDayAlert.active).toBe(true);
    expect(data.threeDayAlert.consecutiveDays).toBe(3);
    expect(data.unusedFeatures.length).toBeGreaterThan(0);
  });
});
