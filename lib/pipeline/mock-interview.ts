import { z } from "zod";
import { EvidenceRefSchema, type DraftResume, type JobSignalOutput } from "./schemas";

export const InterviewCategorySchema = z.enum([
  "behavioral",
  "technical",
  "role_specific",
  "why_company",
]);

export const MockQuestionSchema = z.object({
  id: z.string(),
  category: InterviewCategorySchema,
  question: z.string(),
  probedBulletIds: z.array(z.string()).min(1),
  probedBulletTexts: z.array(z.string()).min(1),
  evidenceRefs: z.array(EvidenceRefSchema).min(1),
});

export const MockInterviewPackSchema = z.object({
  disclaimer: z.string(),
  questions: z.array(MockQuestionSchema).length(8),
});

export type MockQuestion = z.infer<typeof MockQuestionSchema>;
export type MockInterviewPack = z.infer<typeof MockInterviewPackSchema>;

export const MOCK_INTERVIEW_DISCLAIMER =
  "UdaanWerk generates likely questions; it does not predict or grade outcomes.";

export function generateMockQuestions(
  draft: DraftResume,
  jobSignals: JobSignalOutput
): MockInterviewPack {
  const bullets =
    draft.provenance.length > 0
      ? draft.provenance
      : [
          {
            bulletId: "fallback-1",
            section: "work" as const,
            text: draft.basics.summary || `${draft.basics.label} experience`,
            evidence: {
              sourceId: "master:work",
              kind: "linkedin_pdf" as const,
              locator: "work:0",
            },
            unresolved: false,
          },
        ];

  const pick = (idx: number) => bullets[idx % bullets.length]!;
  const skill0 = jobSignals.mustHaveSkills[0] ?? "your primary stack";
  const skill1 = jobSignals.mustHaveSkills[1] ?? "system reliability";

  const templates: Array<{
    id: string;
    category: z.infer<typeof InterviewCategorySchema>;
    question: (bText: string) => string;
    bulletIdx: number;
  }> = [
    {
      id: "q-beh-1",
      category: "behavioral",
      bulletIdx: 0,
      question: (b) =>
        `Walk me through the hardest tradeoff you faced while achieving: "${b}".`,
    },
    {
      id: "q-beh-2",
      category: "behavioral",
      bulletIdx: 1,
      question: (b) =>
        `Tell me about a time teammates disagreed on the approach behind "${b}"—how did you resolve it?`,
    },
    {
      id: "q-tech-1",
      category: "technical",
      bulletIdx: 0,
      question: (b) =>
        `How did you measure and validate "${b}" using ${skill0}, and what bottleneck appeared first?`,
    },
    {
      id: "q-tech-2",
      category: "technical",
      bulletIdx: 2,
      question: (b) =>
        `If traffic grew 10x on the system behind "${b}", what would break in ${skill1} and how would you redesign it?`,
    },
    {
      id: "q-role-1",
      category: "role_specific",
      bulletIdx: 1,
      question: (b) =>
        `For this ${jobSignals.title} role, how does your experience in "${b}" translate to our production environment?`,
    },
    {
      id: "q-role-2",
      category: "role_specific",
      bulletIdx: 3,
      question: (b) =>
        `What monitoring, testing, or verification did you put around "${b}" before shipping?`,
    },
    {
      id: "q-why-1",
      category: "why_company",
      bulletIdx: 0,
      question: (b) =>
        `Why does this ${jobSignals.title} role fit the trajectory from "${b}"?`,
    },
    {
      id: "q-why-2",
      category: "why_company",
      bulletIdx: 2,
      question: (b) =>
        `Which part of our roadmap would you apply the lessons from "${b}" to in your first 60 days?`,
    },
  ];

  const questions: MockQuestion[] = templates.map((t) => {
    const b = pick(t.bulletIdx);
    return MockQuestionSchema.parse({
      id: t.id,
      category: t.category,
      question: t.question(b.text),
      probedBulletIds: [b.bulletId],
      probedBulletTexts: [b.text],
      evidenceRefs: [b.evidence],
    });
  });

  return MockInterviewPackSchema.parse({
    disclaimer: MOCK_INTERVIEW_DISCLAIMER,
    questions,
  });
}
