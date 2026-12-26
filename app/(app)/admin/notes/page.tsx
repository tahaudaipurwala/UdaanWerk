import { createAdminClient } from "@/lib/supabase/admin";
import { groupSessionNotesByRoute } from "@/lib/admin/measurement";
import { SessionNotesView } from "@/components/admin/SessionNotesView";

export const dynamic = "force-dynamic";

export default async function AdminSessionNotesPage() {
  const admin = createAdminClient();
  const [notesRes, profilesRes] = await Promise.all([
    admin
      .from("session_notes")
      .select("id, route, friction_point, verbatim_quote, severity, created_at")
      .order("created_at", { ascending: false })
      .limit(200),
    admin.from("profiles").select("id, display_name").limit(100),
  ]);

  const groups = groupSessionNotesByRoute(notesRes.data ?? []);
  const users = (profilesRes.data ?? []).map((p) => ({
    id: p.id,
    label: p.display_name || p.id.slice(0, 8),
  }));

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-[26px] font-bold tracking-[-0.02em] text-ink">
          Session Observation Notes
        </h1>
        <p className="mt-1 text-sm text-muted">
          Admin-only verbatim observation log (hidden from observed users).
        </p>
      </div>

      <SessionNotesView users={users} groups={groups} />
    </section>
  );
}
