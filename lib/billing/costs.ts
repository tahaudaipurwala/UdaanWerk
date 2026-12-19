const COST_PER_1K_INPUT: Record<string, number> = {
  system: 0,
  gemini: 0.00015,
  openai: 0.0005,
  anthropic: 0.001,
};

const COST_PER_1K_OUTPUT: Record<string, number> = {
  system: 0,
  gemini: 0.0006,
  openai: 0.0015,
  anthropic: 0.005,
};

export function estimateCostUsd(
  provider: string,
  inputTokens: number,
  outputTokens: number
): number {
  const inRate = COST_PER_1K_INPUT[provider] ?? 0;
  const outRate = COST_PER_1K_OUTPUT[provider] ?? 0;
  return Number(
    ((inputTokens / 1000) * inRate + (outputTokens / 1000) * outRate).toFixed(6)
  );
}

export function isMonthlyLlmCapExceeded(currentMonthlyUsd: number): boolean {
  const cap = Number(process.env.MONTHLY_LLM_SPEND_CAP_USD ?? "500");
  return currentMonthlyUsd >= cap;
}

/**
 * Alerts if LLM cost per paying user exceeds 15% of revenue.
 */
export function isCostPerPayingUserAlert(
  totalPayingCostUsd: number,
  totalPayingRevenueUsd: number
): boolean {
  if (totalPayingRevenueUsd <= 0) return false;
  return totalPayingCostUsd / totalPayingRevenueUsd > 0.15;
}
