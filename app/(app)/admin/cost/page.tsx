import { createAdminClient } from "@/lib/supabase/admin";
import { computeCostDashboardData, type GenerationCostRow } from "@/lib/admin/cost-dashboard";
import { CostDashboardView } from "@/components/admin/CostDashboardView";

export const dynamic = "force-dynamic";

export default async function AdminCostPage() {
  const admin = createAdminClient();
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);

  const [gensRes, funnelRes, flagsRes, subsRes] = await Promise.all([
    admin
      .from("generations")
      .select("user_id, model, cost_usd_estimate, token_usage, created_at")
      .gte("created_at", monthStart.toISOString()),
    admin.from("funnel_events").select("user_id, step"),
    admin.from("feature_flags").select("key, enabled"),
    admin
      .from("subscriptions")
      .select("user_id, plan, status, seats")
      .in("status", ["active", "trialing"]),
  ]);

  const disabledFlagKeys = new Set(
    (flagsRes.data ?? []).filter((f) => !f.enabled).map((f) => f.key)
  );
  const payingSubs = (subsRes.data ?? []).filter(
    (s) => s.plan === "pro" || s.plan === "team"
  );
  const payingUserIds = new Set(payingSubs.map((s) => s.user_id));
  const monthlyPayingRevenueUsd = payingSubs.reduce(
    (sum, s) => sum + (s.plan === "team" ? 8 * (s.seats ?? 3) : 12),
    0
  );

  const data = computeCostDashboardData({
    generations: (gensRes.data ?? []) as GenerationCostRow[],
    funnelEvents: funnelRes.data ?? [],
    disabledFlagKeys,
    payingUserIds,
    monthlyPayingRevenueUsd,
  });

  return <CostDashboardView data={data} />;
}
