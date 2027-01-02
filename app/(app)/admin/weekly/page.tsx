import { createAdminClient } from "@/lib/supabase/admin";
import { computeWeeklySnapshot } from "@/lib/admin/weekly";
import { WeeklyDashboardView } from "@/components/admin/WeeklyDashboardView";
import type { SessionNoteRow } from "@/lib/admin/measurement";

export const dynamic = "force-dynamic";

export default async function AdminWeeklyPage() {
  const admin = createAdminClient();
  const twelveWeeksAgo = new Date(Date.now() - 84 * 24 * 60 * 60 * 1000).toISOString();

  const [funnelRes, profilesRes, subsRes, gensRes, notesRes] = await Promise.all([
    admin
      .from("funnel_events")
      .select("user_id, step, metadata, created_at")
      .gte("created_at", twelveWeeksAgo),
    admin.from("profiles").select("id, created_at"),
    admin.from("subscriptions").select("user_id, plan, status, created_at"),
    admin
      .from("generations")
      .select("user_id, cost_usd_estimate, created_at")
      .gte("created_at", twelveWeeksAgo),
    admin
      .from("session_notes")
      .select("id, user_id, observer_email, route, friction_point, verbatim_quote, severity, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const snapshot = computeWeeklySnapshot({
    funnelEvents: (funnelRes.data ?? []).map((e) => ({
      user_id: e.user_id,
      step: e.step,
      metadata: (e.metadata as Record<string, unknown> | null) ?? null,
      created_at: e.created_at,
    })),
    profiles: profilesRes.data ?? [],
    subscriptions: subsRes.data ?? [],
    generations: gensRes.data ?? [],
    sessionNotes: (notesRes.data ?? []) as SessionNoteRow[],
  });

  return <WeeklyDashboardView snapshot={snapshot} />;
}
