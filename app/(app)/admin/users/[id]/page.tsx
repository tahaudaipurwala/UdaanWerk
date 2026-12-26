import { createAdminClient } from "@/lib/supabase/admin";
import { buildUserTimeline } from "@/lib/admin/measurement";

export const dynamic = "force-dynamic";

export default async function AdminUserTimelinePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const admin = createAdminClient();

  const [profileRes, funnelRes, gensRes, notesRes, threadsRes] =
    await Promise.all([
      admin
        .from("profiles")
        .select("id, display_name, region_mode, created_at")
        .eq("id", id)
        .maybeSingle(),
      admin
        .from("funnel_events")
        .select("id, step, created_at")
        .eq("user_id", id)
        .order("created_at", { ascending: true }),
      admin
        .from("generations")
        .select("id, score, template_id, created_at")
        .eq("user_id", id)
        .order("created_at", { ascending: true }),
      admin
        .from("session_notes")
        .select("id, route, friction_point, severity, created_at")
        .eq("user_id", id)
        .order("created_at", { ascending: true }),
      admin
        .from("support_threads")
        .select("id")
        .eq("user_id", id),
    ]);

  const threadIds = (threadsRes.data ?? []).map((t) => t.id);
  const { data: supportMessages } = threadIds.length
    ? await admin
        .from("support_messages")
        .select("id, direction, body, created_at")
        .in("thread_id", threadIds)
    : { data: [] };

  const timeline = buildUserTimeline({
    funnelEvents: funnelRes.data ?? [],
    generations: gensRes.data ?? [],
    sessionNotes: notesRes.data ?? [],
    supportMessages: supportMessages ?? [],
  });

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-[26px] font-bold tracking-[-0.02em] text-ink">
          User Timeline — {profileRes.data?.display_name ?? id.slice(0, 8)}
        </h1>
        <p className="mt-1 text-xs font-mono text-muted">
          {id} · {profileRes.data?.region_mode ?? "us_uk"} · {timeline.length} events
        </p>
      </div>

      <ol className="space-y-3 border-l-2 border-border pl-5">
        {timeline.map((ev) => (
          <li
            key={ev.id}
            className="rounded-[12px] border border-border bg-surface p-4 shadow-[var(--shadow-card)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-brand">{ev.title}</span>
              <span className="text-muted">
                {new Date(ev.timestamp).toLocaleString()}
              </span>
            </div>
            <p className="mt-1 text-sm text-ink">{ev.detail}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
