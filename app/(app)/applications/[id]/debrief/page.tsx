import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { DraftResumeSchema } from "@/lib/pipeline/schemas";
import { DebriefNotesSchema } from "@/lib/pipeline/debrief";
import { DebriefForm } from "@/components/applications/DebriefForm";
import { MILESTONE8_COPY } from "@/lib/copy/milestone8";

export const dynamic = "force-dynamic";

export default async function ApplicationDebriefPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const { data: app } = await supabase
    .from("applications")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!app) redirect("/applications");

  let bullets: Array<{ bulletId: string; text: string }> = [];
  if (app.generation_id) {
    const { data: gen } = await supabase
      .from("generations")
      .select("draft")
      .eq("id", app.generation_id)
      .eq("user_id", user.id)
      .maybeSingle();
    const parsed = DraftResumeSchema.safeParse(gen?.draft);
    if (parsed.success) {
      bullets = parsed.data.provenance.map((p) => ({
        bulletId: p.bulletId,
        text: p.text,
      }));
    }
  }

  const parsedDebrief = DebriefNotesSchema.safeParse(app.debrief_notes ?? {});
  const initial = parsedDebrief.success
    ? parsedDebrief.data
    : { questionsAsked: [], resonatedBulletIds: [], fellFlatBulletIds: [], summaryNotes: "" };

  return (
    <div className="space-y-6">
      <Link
        href="/applications"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {MILESTONE8_COPY.debrief.backLabel}
      </Link>

      <div>
        <h1 className="text-[26px] font-bold tracking-[-0.02em] text-ink">
          {MILESTONE8_COPY.debrief.heading} — {app.role} @ {app.company}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {MILESTONE8_COPY.debrief.subheading}
        </p>
      </div>

      <DebriefForm
        applicationId={app.id}
        roleFamily="backend_engineering"
        bullets={bullets}
        initialQuestions={initial.questionsAsked}
        initialResonated={initial.resonatedBulletIds}
        initialFellFlat={initial.fellFlatBulletIds}
        initialNotes={initial.summaryNotes}
      />
    </div>
  );
}
