import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { deterministicJobPrePass } from "@/lib/pipeline/analyst";
import { DraftResumeSchema } from "@/lib/pipeline/schemas";
import { generateMockQuestions } from "@/lib/pipeline/mock-interview";
import { MockInterviewView } from "@/components/generate/MockInterviewView";
import { MILESTONE8_COPY } from "@/lib/copy/milestone8";

export const dynamic = "force-dynamic";

export default async function MockInterviewPage({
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

  const [genRes, notesRes] = await Promise.all([
    supabase
      .from("generations")
      .select("id, draft, jobs(jd_text)")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("interview_practice_notes")
      .select("question_id, notes")
      .eq("generation_id", id)
      .eq("user_id", user.id),
  ]);

  if (!genRes.data?.draft) redirect("/generate");
  const parsedResume = DraftResumeSchema.safeParse(genRes.data.draft);
  if (!parsedResume.success) redirect("/generate");

  const jobInfo = genRes.data.jobs as { jd_text?: string } | null;
  const jobSignals = deterministicJobPrePass(
    jobInfo?.jd_text ?? `${parsedResume.data.basics.label} role`
  );
  const pack = generateMockQuestions(parsedResume.data, jobSignals);

  const initialNotes: Record<string, string> = {};
  for (const row of notesRes.data ?? []) {
    initialNotes[row.question_id] = row.notes;
  }

  return (
    <div className="space-y-6">
      <Link
        href="/generate"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {MILESTONE8_COPY.mockInterview.backLabel}
      </Link>

      <h1 className="text-[26px] font-bold tracking-[-0.02em] text-ink">
        {MILESTONE8_COPY.mockInterview.heading}
      </h1>

      <MockInterviewView
        generationId={id}
        questions={pack.questions}
        initialNotes={initialNotes}
      />
    </div>
  );
}
