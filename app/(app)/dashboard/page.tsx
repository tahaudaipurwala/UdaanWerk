import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { CompletenessBar } from "@/app/(app)/profile/_components/CompletenessBar";
import { AchievementNudgeToast } from "@/components/dashboard/AchievementNudgeToast";
import { SinceLastVisitCard } from "@/components/dashboard/SinceLastVisitCard";
import { ScoreSparkline } from "@/components/dashboard/ScoreSparkline";
import { MILESTONE6_COPY } from "@/lib/copy/milestone6";
import { MILESTONE12_COPY } from "@/lib/copy/milestone12";
import {
  buildSinceLastVisitSummary,
  computeConsecutiveWeekStreak,
} from "@/lib/retention/what-changed";
import type { ApplicationStatus } from "@/lib/supabase/database.types";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();

  const [
    profileRes,
    sourcesRes,
    credsRes,
    achsRes,
    recentAchRes,
    generationsRes,
    applicationsRes,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("last_visited_at")
      .eq("id", user.id)
      .maybeSingle(),
    supabase.from("sources").select("kind").eq("user_id", user.id),
    supabase.from("credentials").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase
      .from("achievements")
      .select("id, occurred_on, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("achievements")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("created_at", sevenDaysAgo),
    supabase
      .from("generations")
      .select("id, score, template_id, starred, provenance, created_at, jobs(title)")
      .eq("user_id", user.id)
      .eq("status", "complete")
      .gte("created_at", ninetyDaysAgo)
      .order("starred", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("applications")
      .select("id, company, role, status, next_action_on, updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false }),
  ]);

  const lastVisitedAt = profileRes.data?.last_visited_at ?? new Date().toISOString();
  // Record current visit timestamp for next return
  await supabase
    .from("profiles")
    .update({ last_visited_at: new Date().toISOString() })
    .eq("id", user.id);

  const sources = sourcesRes.data ?? [];
  const allAchs = achsRes.data ?? [];
  const completedSections = [
    sources.some((s) => s.kind === "github"),
    sources.some((s) => s.kind === "linkedin_pdf"),
    (credsRes.count ?? 0) > 0,
    allAchs.length > 0,
  ].filter(Boolean).length;
  const completenessPercent = Math.round((completedSections / 4) * 100);

  const generations = generationsRes.data ?? [];
  const applications = applicationsRes.data ?? [];

  const sinceLastVisit = buildSinceLastVisitSummary({
    lastVisitedAt,
    roleFamily: "backend_engineering",
    generations,
    applications,
  });

  const streak = computeConsecutiveWeekStreak(
    allAchs.map((a) => a.occurred_on ?? a.created_at)
  );

  const readyToApply = generations.filter((g) => {
    const prov = Array.isArray(g.provenance)
      ? (g.provenance as Array<{ unresolved?: boolean }>)
      : [];
    const allResolved = prov.length > 0 && prov.every((p) => !p.unresolved);
    return (g.score ?? 0) >= 80 && allResolved;
  });

  const statusCounts: Record<ApplicationStatus, number> = {
    saved: 0,
    applied: 0,
    interviewing: 0,
    offer: 0,
    rejected: 0,
    ghosted: 0,
  };
  for (const app of applications) {
    statusCounts[app.status] += 1;
  }

  const copy = MILESTONE6_COPY.dashboard;
  const showNudge = (recentAchRes.count ?? 0) === 0;

  return (
    <section aria-labelledby="dashboard-heading" className="space-y-6">
      <div>
        <h1
          id="dashboard-heading"
          className="text-[28px] leading-[1.15] font-bold tracking-[-0.02em] text-ink md:text-[32px]"
        >
          {copy.heading}
        </h1>
        <p className="mt-1 text-sm text-muted">{copy.subheading}</p>
      </div>

      {/* Single consolidated "Since your last visit" card */}
      <SinceLastVisitCard summary={sinceLastVisit} />

      <AchievementNudgeToast shouldShow={showNudge} />

      {streak.showStreak && (
        <p className="rounded-[12px] border border-border bg-surface px-4 py-2.5 text-xs font-medium text-ink">
          {MILESTONE12_COPY.streak.summary(streak.totalAchievements, streak.consecutiveWeeks)}
        </p>
      )}

      <CompletenessBar
        percent={completenessPercent}
        completedCount={completedSections}
        totalCount={4}
      />

      <ScoreSparkline
        initialPoints={generations.map((g) => ({
          id: g.id,
          score: g.score ?? 0,
          templateId: g.template_id ?? "plain-ats",
          starred: g.starred,
          createdAt: g.created_at,
        }))}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Ready to apply */}
        <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
              {copy.readyTitle}
            </h2>
            <Link href="/generate" className="text-xs font-semibold text-brand hover:underline">
              {copy.readyOpenCta}
            </Link>
          </div>
          {readyToApply.length === 0 ? (
            <p className="mt-3 text-sm text-muted">{copy.readyEmpty}</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {readyToApply.slice(0, 5).map((g) => {
                const job = g.jobs as { title?: string } | null;
                return (
                  <li
                    key={g.id}
                    className="flex items-center justify-between rounded-[12px] border border-border bg-surface-alt/60 px-3.5 py-2.5 text-sm"
                  >
                    <Link
                      href={`/generate/${g.id}/cover-letter`}
                      className="font-medium text-ink hover:underline"
                    >
                      {job?.title ?? "Tailored Resume"}
                    </Link>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      {g.score}/100
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Application pipeline snapshot */}
        <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
              {copy.pipelineTitle}
            </h2>
            <Link href="/applications" className="text-xs font-semibold text-brand hover:underline">
              {copy.pipelineOpenCta}
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3">
            {(Object.keys(statusCounts) as ApplicationStatus[]).map((st) => (
              <div
                key={st}
                className="rounded-[12px] border border-border bg-surface-alt/60 p-3 text-center"
              >
                <p className="text-lg font-bold text-ink">{statusCounts[st]}</p>
                <p className="text-xs text-muted">
                  {MILESTONE6_COPY.applications.statuses[st]}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
