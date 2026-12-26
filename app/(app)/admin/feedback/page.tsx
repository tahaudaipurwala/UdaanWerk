import { createAdminClient } from "@/lib/supabase/admin";
import { FeedbackCategorizerView } from "@/components/admin/FeedbackCategorizerView";

export const dynamic = "force-dynamic";

export default async function AdminFeedbackPage() {
  const admin = createAdminClient();
  const { data: rows } = await admin
    .from("feedback")
    .select("id, route, message, category, count_toward_m11")
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-[26px] font-bold tracking-[-0.02em] text-ink">
          Feedback Categorizer
        </h1>
        <p className="mt-1 text-sm text-muted">
          Triage in-app feedback and mark items toward onboarding improvements.
        </p>
      </div>
      <FeedbackCategorizerView initialRows={rows ?? []} />
    </section>
  );
}
