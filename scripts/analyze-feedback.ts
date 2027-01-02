import { writeFile } from "node:fs/promises";
import path from "node:path";
import { createAdminClient } from "@/lib/supabase/admin";
import { analyzeFeedbackToMarkdown, type SessionNoteAnalysisRow } from "@/lib/admin/analyze-feedback";

async function main() {
  const admin = createAdminClient();
  const sinceIso = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const [notesRes, feedbackRes, supportRes, funnelRes] = await Promise.all([
    admin
      .from("session_notes")
      .select("id, user_id, observer_email, route, friction_point, verbatim_quote, severity, created_at")
      .gte("created_at", sinceIso)
      .order("created_at", { ascending: false }),
    admin
      .from("feedback")
      .select("id, user_id, route, category, message, created_at")
      .gte("created_at", sinceIso)
      .order("created_at", { ascending: false }),
    admin
      .from("support_threads")
      .select("id, category, subject")
      .gte("created_at", sinceIso),
    admin
      .from("funnel_events")
      .select("user_id, step, metadata, created_at")
      .gte("created_at", sinceIso),
  ]);

  const markdown = analyzeFeedbackToMarkdown({
    sessionNotes: (notesRes.data ?? []) as SessionNoteAnalysisRow[],
    feedbackRows: (feedbackRes.data ?? []).map((f) => ({
      id: f.id,
      user_id: f.user_id,
      route: f.route,
      category: f.category,
      message: f.message,
      created_at: f.created_at,
    })),
    supportThreads: (supportRes.data ?? []).map((t) => ({
      id: t.id,
      category: t.category,
      subject: t.subject,
    })),
    funnelEvents: (funnelRes.data ?? []).map((e) => ({
      user_id: e.user_id,
      step: e.step,
      metadata: (e.metadata as Record<string, unknown> | null) ?? null,
      created_at: e.created_at,
    })),
  });

  const outPath = path.join(process.cwd(), "docs", "m11-candidates.md");
  await writeFile(outPath, markdown, "utf8");
  console.log(`Wrote ${outPath}`);
}

main().catch((err) => {
  console.error("Failed to analyze feedback:", err);
  process.exit(1);
});
