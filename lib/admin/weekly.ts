import { computeFunnelSummary } from "@/lib/analytics/funnel";
import { isCostPerPayingUserAlert } from "@/lib/billing/costs";
import type { SessionNoteRow } from "@/lib/admin/measurement";

export type MetricStatus = "green" | "amber" | "red";

export interface WeeklyMetricCard {
  key: "activation" | "return7d" | "conversion" | "cost_ratio";
  label: string;
  valueLabel: string;
  numericValue: number;
  deltaLabel: string;
  status: MetricStatus;
  sparkline: number[]; // 12 weekly points
}

export interface ReferrerStat {
  referrer: string;
  count: number;
}

export interface WeeklyQuestion {
  weekNumber: number;
  question: string;
}

export const WEEKLY_QUESTIONS: WeeklyQuestion[] = [
  { weekNumber: 1, question: "What's the #1 thing users are asking for that we don't have?" },
  { weekNumber: 2, question: "What are we paying for that nobody uses?" },
  { weekNumber: 3, question: "Where do users stall?" },
  { weekNumber: 4, question: "What would make a user tell a friend?" },
];

export function getQuestionOfTheWeek(date: Date = new Date()): WeeklyQuestion {
  const startOfYear = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const dayOfYear = Math.floor((date.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
  const isoWeek = Math.floor(dayOfYear / 7);
  return WEEKLY_QUESTIONS[isoWeek % WEEKLY_QUESTIONS.length];
}

export interface WeeklySnapshotInput {
  now?: Date;
  funnelEvents: Array<{ user_id: string; step: string; metadata?: Record<string, unknown> | null; created_at: string }>;
  profiles: Array<{ id: string; created_at: string }>;
  subscriptions: Array<{ user_id: string; plan: string; status: string; created_at: string }>;
  generations: Array<{ user_id: string; cost_usd_estimate: number | null; created_at: string }>;
  sessionNotes: SessionNoteRow[];
}

export interface WeeklySnapshot {
  metrics: WeeklyMetricCard[];
  newSignupsThisWeek: number;
  topReferrers: ReferrerStat[];
  topSessionNotes: SessionNoteRow[];
  questionOfTheWeek: WeeklyQuestion;
}

/**
 * Reuses M10's funnel and cost thresholds as the single source of truth:
 * - Activation >= 35% green, >= 20% amber, < 20% red
 * - 7-day return >= 25% green, >= 12% amber, < 12% red
 * - Free -> paid >= 5% green, >= 2% amber, < 2% red
 * - Cost / revenue <= 15% green (via isCostPerPayingUserAlert), <= 25% amber, > 25% red
 */
export function getMetricStatus(
  key: WeeklyMetricCard["key"],
  pctValue: number,
  costRatioAlert?: boolean,
): MetricStatus {
  if (key === "activation") {
    if (pctValue >= 35) return "green";
    if (pctValue >= 20) return "amber";
    return "red";
  }
  if (key === "return7d") {
    if (pctValue >= 25) return "green";
    if (pctValue >= 12) return "amber";
    return "red";
  }
  if (key === "conversion") {
    if (pctValue >= 5) return "green";
    if (pctValue >= 2) return "amber";
    return "red";
  }
  if (costRatioAlert === false && pctValue <= 15) return "green";
  if (pctValue <= 25) return "amber";
  return "red";
}

function formatDelta(current: number, previous: number, suffix = "%"): string {
  const diff = current - previous;
  const sign = diff > 0 ? "+" : "";
  return `${sign}${diff.toFixed(1)}${suffix} WoW`;
}

export function computeWeeklySnapshot(input: WeeklySnapshotInput): WeeklySnapshot {
  const now = input.now ?? new Date();
  const weekMs = 7 * 24 * 60 * 60 * 1000;
  const thisWeekStart = now.getTime() - weekMs;

  const payingUserIds = new Set(
    input.subscriptions
      .filter((s) => (s.plan === "pro" || s.plan === "team") && (s.status === "active" || s.status === "trialing"))
      .map((s) => s.user_id),
  );

  // Build 12-week buckets (oldest -> newest)
  const activationSeries: number[] = [];
  const returnSeries: number[] = [];
  const conversionSeries: number[] = [];
  const costRatioSeries: number[] = [];

  for (let w = 11; w >= 0; w--) {
    const bucketEnd = now.getTime() - w * weekMs;
    const bucketStart = bucketEnd - weekMs;

    const eventsUpToEnd = input.funnelEvents.filter((e) => new Date(e.created_at).getTime() <= bucketEnd);
    const eventsInWeek = input.funnelEvents.filter((e) => {
      const t = new Date(e.created_at).getTime();
      return t >= bucketStart && t <= bucketEnd;
    });

    const summary = computeFunnelSummary(eventsInWeek.length > 0 ? eventsInWeek : eventsUpToEnd);
    activationSeries.push(Math.round(summary.activationRatePct * 10) / 10);

    // 7-day return rate: users with an event >= 24h and <= 7d after their first event
    const eventsForReturn = eventsInWeek.length > 0 ? eventsInWeek : eventsUpToEnd;
    const byUser = new Map<string, number[]>();
    for (const ev of eventsForReturn) {
      const list = byUser.get(ev.user_id) ?? [];
      list.push(new Date(ev.created_at).getTime());
      byUser.set(ev.user_id, list);
    }
    let returnedCount = 0;
    for (const times of byUser.values()) {
      const minT = Math.min(...times);
      if (times.some((t) => t - minT >= 24 * 3600 * 1000 && t - minT <= 7 * 24 * 3600 * 1000)) {
        returnedCount += 1;
      }
    }
    const retPct = byUser.size > 0 ? (returnedCount / byUser.size) * 100 : 0;
    returnSeries.push(Math.round(retPct * 10) / 10);

    const profilesUpToEnd = input.profiles.filter((p) => new Date(p.created_at).getTime() <= bucketEnd);
    const paidUpToEnd = input.subscriptions.filter(
      (s) =>
        new Date(s.created_at).getTime() <= bucketEnd &&
        (s.plan === "pro" || s.plan === "team") &&
        (s.status === "active" || s.status === "trialing"),
    );
    const convPct =
      profilesUpToEnd.length > 0 ? (paidUpToEnd.length / profilesUpToEnd.length) * 100 : 0;
    conversionSeries.push(Math.round(convPct * 10) / 10);

    const payingCost = input.generations
      .filter((g) => {
        const t = new Date(g.created_at).getTime();
        return t >= bucketStart && t <= bucketEnd && payingUserIds.has(g.user_id);
      })
      .reduce((sum, g) => sum + (g.cost_usd_estimate ?? 0), 0);
    const monthlyRev = Math.max(paidUpToEnd.length * 12, 0);
    const ratioPct = monthlyRev > 0 ? (payingCost / (monthlyRev / 4)) * 100 : 0;
    costRatioSeries.push(Math.round(ratioPct * 10) / 10);
  }

  const curAct = activationSeries[11] ?? 0;
  const prevAct = activationSeries[10] ?? 0;
  const curRet = returnSeries[11] ?? 0;
  const prevRet = returnSeries[10] ?? 0;
  const curConv = conversionSeries[11] ?? 0;
  const prevConv = conversionSeries[10] ?? 0;
  const curCost = costRatioSeries[11] ?? 0;
  const prevCost = costRatioSeries[10] ?? 0;

  const totalPayingCost = input.generations
    .filter((g) => payingUserIds.has(g.user_id) && new Date(g.created_at).getTime() >= thisWeekStart)
    .reduce((sum, g) => sum + (g.cost_usd_estimate ?? 0), 0);
  const weeklyPayingRevenue = payingUserIds.size * 3;
  const costAlert = isCostPerPayingUserAlert(totalPayingCost, weeklyPayingRevenue);

  const metrics: WeeklyMetricCard[] = [
    {
      key: "activation",
      label: "Activation rate (7d)",
      valueLabel: `${curAct.toFixed(1)}%`,
      numericValue: curAct,
      deltaLabel: formatDelta(curAct, prevAct),
      status: getMetricStatus("activation", curAct),
      sparkline: activationSeries,
    },
    {
      key: "return7d",
      label: "7-day return rate",
      valueLabel: `${curRet.toFixed(1)}%`,
      numericValue: curRet,
      deltaLabel: formatDelta(curRet, prevRet),
      status: getMetricStatus("return7d", curRet),
      sparkline: returnSeries,
    },
    {
      key: "conversion",
      label: "Free → Paid conversion",
      valueLabel: `${curConv.toFixed(1)}%`,
      numericValue: curConv,
      deltaLabel: formatDelta(curConv, prevConv),
      status: getMetricStatus("conversion", curConv),
      sparkline: conversionSeries,
    },
    {
      key: "cost_ratio",
      label: "Cost / Paying Revenue",
      valueLabel: `${curCost.toFixed(1)}%`,
      numericValue: curCost,
      deltaLabel: formatDelta(curCost, prevCost),
      status: getMetricStatus("cost_ratio", curCost, costAlert),
      sparkline: costRatioSeries,
    },
  ];

  // Block B: New signups + top 3 referrers
  const newSignupsThisWeek = input.profiles.filter(
    (p) => new Date(p.created_at).getTime() >= thisWeekStart,
  ).length;

  const refCounts = new Map<string, number>();
  for (const ev of input.funnelEvents) {
    if (ev.step !== "signup") continue;
    if (new Date(ev.created_at).getTime() < thisWeekStart) continue;
    const ref =
      typeof ev.metadata?.referrer === "string" && ev.metadata.referrer.trim()
        ? ev.metadata.referrer.trim()
        : "direct";
    refCounts.set(ref, (refCounts.get(ref) ?? 0) + 1);
  }
  const topReferrers: ReferrerStat[] = Array.from(refCounts.entries())
    .map(([referrer, count]) => ({ referrer, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);

  // Block C: 3 highest-severity session notes from this week
  const severityRank = { blocker: 3, friction: 2, nit: 1 } as const;
  const topSessionNotes = input.sessionNotes
    .filter((n) => new Date(n.created_at).getTime() >= thisWeekStart)
    .sort((a, b) => {
      const rankDiff = (severityRank[b.severity] ?? 0) - (severityRank[a.severity] ?? 0);
      return rankDiff || new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    })
    .slice(0, 3);

  return {
    metrics,
    newSignupsThisWeek,
    topReferrers,
    topSessionNotes,
    questionOfTheWeek: getQuestionOfTheWeek(now),
  };
}

export { validateWeeklyReview, type WeeklyReviewSubmission } from "@/lib/admin/weekly-review";
