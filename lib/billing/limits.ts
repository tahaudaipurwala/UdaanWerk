import { GRACE_PERIOD_DAYS, PLANS, type PlanId } from "./plans";

export function resolveEffectivePlan(sub: {
  plan: PlanId;
  status: "active" | "past_due" | "canceled" | "trialing";
  current_period_end: string | null;
}, now = new Date()): {
  effectivePlan: PlanId;
  inGracePeriod: boolean;
  graceDaysRemaining: number;
} {
  if (sub.plan === "free") {
    return { effectivePlan: "free", inGracePeriod: false, graceDaysRemaining: 0 };
  }
  if (sub.status === "active" || sub.status === "trialing") {
    return { effectivePlan: sub.plan, inGracePeriod: false, graceDaysRemaining: 0 };
  }

  if (sub.status === "past_due" && sub.current_period_end) {
    const endMs = new Date(sub.current_period_end).getTime();
    const graceEndMs = endMs + GRACE_PERIOD_DAYS * 24 * 60 * 60 * 1000;
    if (now.getTime() <= graceEndMs) {
      const daysLeft = Math.max(
        1,
        Math.ceil((graceEndMs - now.getTime()) / (24 * 60 * 60 * 1000))
      );
      return {
        effectivePlan: sub.plan,
        inGracePeriod: true,
        graceDaysRemaining: daysLeft,
      };
    }
  }

  return { effectivePlan: "free", inGracePeriod: false, graceDaysRemaining: 0 };
}

export function checkGenerationQuota(plan: PlanId, usedThisMonth: number): {
  allowed: boolean;
  limit: number;
} {
  const limit = PLANS[plan].generations_per_month;
  return {
    allowed: usedThisMonth < limit,
    limit,
  };
}

export function checkWatchlistQuota(plan: PlanId, currentCount: number): {
  allowed: boolean;
  limit: number;
} {
  const limit = PLANS[plan].watchlist_companies;
  return {
    allowed: currentCount < limit,
    limit,
  };
}

export function checkResumeLinkQuota(plan: PlanId, currentCount: number): {
  allowed: boolean;
  limit: number;
} {
  const limit = PLANS[plan].resume_links;
  return {
    allowed: currentCount < limit,
    limit,
  };
}
