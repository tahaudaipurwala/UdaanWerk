import { createHash } from "node:crypto";
import type { PlanId } from "@/lib/billing/plans";

export type LlmStage = "analyst" | "writer" | "auditor";
export type LlmProvider = "system" | "gemini" | "openai" | "anthropic";

export const FREE_MONTHLY_TOKEN_BUDGET = 25_000;
export const LLM_CACHE_TTL_DAYS = 30;

export interface StageModelSpec {
  preferred: string;
  fallback: string;
}

/**
 * Per-stage model override:
 * - analyst & auditor use cheapest models that pass the fixture suite
 * - writer keeps the best model (never downgraded)
 */
export const STAGE_MODEL_MAP: Record<
  LlmStage,
  Record<LlmProvider, StageModelSpec>
> = {
  analyst: {
    system: { preferred: "deterministic-v1", fallback: "deterministic-v1" },
    gemini: { preferred: "gemini-2.0-flash-lite", fallback: "gemini-2.0-flash" },
    openai: { preferred: "gpt-4o-mini", fallback: "gpt-4.1-mini" },
    anthropic: { preferred: "claude-3-5-haiku-latest", fallback: "claude-3-5-sonnet-latest" },
  },
  auditor: {
    system: { preferred: "deterministic-v1", fallback: "deterministic-v1" },
    gemini: { preferred: "gemini-2.0-flash-lite", fallback: "gemini-2.0-flash" },
    openai: { preferred: "gpt-4o-mini", fallback: "gpt-4.1-mini" },
    anthropic: { preferred: "claude-3-5-haiku-latest", fallback: "claude-3-5-sonnet-latest" },
  },
  writer: {
    system: { preferred: "deterministic-v1", fallback: "deterministic-v1" },
    gemini: { preferred: "gemini-2.5-pro", fallback: "gemini-2.5-flash" },
    openai: { preferred: "gpt-4o", fallback: "gpt-4o-mini" },
    anthropic: { preferred: "claude-3-7-sonnet-latest", fallback: "claude-3-5-sonnet-latest" },
  },
};

export function resolveStageModel(
  stage: LlmStage,
  provider: LlmProvider,
  explicitModel?: string
): StageModelSpec {
  const spec = STAGE_MODEL_MAP[stage][provider];
  if (explicitModel && stage === "writer") {
    return { preferred: explicitModel, fallback: spec.fallback };
  }
  return spec;
}

export function computePromptHash(prompt: string): string {
  return createHash("sha256").update(prompt).digest("hex");
}

export function computeCacheKey(
  provider: LlmProvider,
  model: string,
  prompt: string
): string {
  return createHash("sha256")
    .update(`${provider}:${model}:${prompt}`)
    .digest("hex");
}

export interface TokenBudgetStatus {
  plan: PlanId;
  budgetTokens: number;
  usedTokens: number;
  remainingTokens: number;
  usagePct: number;
  warning80: boolean;
  exhausted: boolean;
}

export function checkTokenBudget(
  plan: PlanId,
  usedTokensThisMonth: number,
  estimatedAdditionalTokens = 0
): TokenBudgetStatus {
  if (plan !== "free") {
    return {
      plan,
      budgetTokens: Number.POSITIVE_INFINITY,
      usedTokens: usedTokensThisMonth,
      remainingTokens: Number.POSITIVE_INFINITY,
      usagePct: 0,
      warning80: false,
      exhausted: false,
    };
  }

  const budgetTokens = FREE_MONTHLY_TOKEN_BUDGET;
  const effectiveUsed = usedTokensThisMonth + estimatedAdditionalTokens;
  const usagePct = Math.min(100, Math.round((usedTokensThisMonth / budgetTokens) * 100));
  const remainingTokens = Math.max(0, budgetTokens - usedTokensThisMonth);

  return {
    plan,
    budgetTokens,
    usedTokens: usedTokensThisMonth,
    remainingTokens,
    usagePct,
    warning80: usagePct >= 80,
    exhausted: usedTokensThisMonth >= budgetTokens || effectiveUsed > budgetTokens,
  };
}

export class TokenBudgetExceededError extends Error {
  constructor(status: TokenBudgetStatus) {
    super(
      `Free-tier monthly token budget exhausted (${status.usedTokens}/${status.budgetTokens} tokens). Upgrade or wait until next month.`
    );
    this.name = "TokenBudgetExceededError";
  }
}

export interface LlmCacheEntry<T = unknown> {
  key: string;
  provider: string;
  model: string;
  prompt_hash: string;
  response: T;
  tokens_in: number;
  tokens_out: number;
  hit_count: number;
  created_at: string;
}

export interface LlmCacheStore {
  get(key: string): Promise<LlmCacheEntry | null>;
  set(entry: LlmCacheEntry): Promise<void>;
  incrementHit(key: string): Promise<void>;
}

export function createInMemoryLlmCache(): LlmCacheStore {
  const map = new Map<string, LlmCacheEntry>();
  return {
    async get(key) {
      return map.get(key) ?? null;
    },
    async set(entry) {
      map.set(entry.key, entry);
    },
    async incrementHit(key) {
      const existing = map.get(key);
      if (existing) {
        existing.hit_count += 1;
      }
    },
  };
}

export interface RoutedGenerateOptions<T> {
  stage: LlmStage;
  provider: LlmProvider;
  explicitModel?: string;
  prompt: string;
  plan: PlanId;
  usedTokensThisMonth: number;
  estimatedTokens?: number;
  containsUserSpecificData: boolean;
  userOptedInToCache?: boolean;
  cacheStore?: LlmCacheStore;
  now?: Date;
  executeFn: (model: string) => Promise<{
    response: T;
    inputTokens: number;
    outputTokens: number;
  }>;
}

export interface RoutedGenerateResult<T> {
  response: T;
  provider: LlmProvider;
  model: string;
  inputTokens: number;
  outputTokens: number;
  cacheHit: boolean;
  savedTokensIn: number;
  savedTokensOut: number;
}

function isCacheFresh(createdAt: string, now: Date): boolean {
  const ageMs = now.getTime() - new Date(createdAt).getTime();
  return ageMs >= 0 && ageMs <= LLM_CACHE_TTL_DAYS * 24 * 60 * 60 * 1000;
}

export async function routedGenerate<T>(
  options: RoutedGenerateOptions<T>
): Promise<RoutedGenerateResult<T>> {
  const {
    stage,
    provider,
    explicitModel,
    prompt,
    plan,
    usedTokensThisMonth,
    estimatedTokens = 0,
    containsUserSpecificData,
    userOptedInToCache = false,
    cacheStore,
    now = new Date(),
    executeFn,
  } = options;

  const modelSpec = resolveStageModel(stage, provider, explicitModel);
  const canUseCache = !containsUserSpecificData || userOptedInToCache;
  const cacheKey = computeCacheKey(provider, modelSpec.preferred, prompt);

  // 1. Check semantic cache before enforcing/deducting quota (cache hits do NOT count against quota)
  if (canUseCache && cacheStore) {
    const cached = await cacheStore.get(cacheKey);
    if (cached && isCacheFresh(cached.created_at, now)) {
      await cacheStore.incrementHit(cacheKey);
      return {
        response: cached.response as T,
        provider,
        model: cached.model,
        inputTokens: 0,
        outputTokens: 0,
        cacheHit: true,
        savedTokensIn: cached.tokens_in,
        savedTokensOut: cached.tokens_out,
      };
    }
  }

  // 2. Enforce free-tier token budget at the router layer before hitting provider
  const budget = checkTokenBudget(plan, usedTokensThisMonth, estimatedTokens);
  if (budget.exhausted) {
    throw new TokenBudgetExceededError(budget);
  }

  // 3. Execute preferred model, fall back to fallback model on error
  let activeModel = modelSpec.preferred;
  let result: { response: T; inputTokens: number; outputTokens: number };
  try {
    result = await executeFn(activeModel);
  } catch (err) {
    if (modelSpec.fallback !== modelSpec.preferred) {
      activeModel = modelSpec.fallback;
      result = await executeFn(activeModel);
    } else {
      throw err;
    }
  }

  // 4. Populate cache if allowed
  if (canUseCache && cacheStore) {
    await cacheStore.set({
      key: cacheKey,
      provider,
      model: activeModel,
      prompt_hash: computePromptHash(prompt),
      response: result.response,
      tokens_in: result.inputTokens,
      tokens_out: result.outputTokens,
      hit_count: 0,
      created_at: now.toISOString(),
    });
  }

  return {
    response: result.response,
    provider,
    model: activeModel,
    inputTokens: result.inputTokens,
    outputTokens: result.outputTokens,
    cacheHit: false,
    savedTokensIn: 0,
    savedTokensOut: 0,
  };
}
