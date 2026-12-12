import { z } from "zod";
import type { JSONResume } from "@/lib/assembler/types";
import { EvidenceRefSchema, type EvidenceRef } from "./schemas";

export const ConversationTurnSchema = z.object({
  signalKey: z.string(),
  question: z.string(),
  answer: z.string().min(3),
});

export const CandidateBulletSchema = z.object({
  bulletId: z.string(),
  text: z.string().min(10),
  verifiedBy: z.literal("user_conversation"),
  evidence: EvidenceRefSchema,
  accepted: z.boolean().default(false),
});

export type ConversationTurn = z.infer<typeof ConversationTurnSchema>;
export type CandidateBullet = z.infer<typeof CandidateBulletSchema>;

const QUESTION_PROMPTS: Array<{
  key: string;
  checkMissing: (profile: JSONResume) => boolean;
  question: (profile: JSONResume) => string;
}> = [
  {
    key: "recent_role_metric",
    checkMissing: (p) => p.awards.length === 0,
    question: (p) =>
      p.work[0]
        ? `At ${p.work[0].name} (${p.work[0].position}), what measurable outcome did you deliver (e.g., latency, customers served per day, or revenue)?`
        : "In your most recent role or project, what measurable outcome did you deliver?",
  },
  {
    key: "scale_context",
    checkMissing: (p) => p.awards.length < 2,
    question: () =>
      "What scale did that system or process operate at (requests/sec, dataset size, or team/user count)?",
  },
  {
    key: "technical_ownership",
    checkMissing: (p) => p.projects.length === 0,
    question: () =>
      "Which tool, language, or architecture decision did you personally own to make that happen?",
  },
  {
    key: "reliability_or_cost",
    checkMissing: () => true,
    question: () =>
      "Did your work reduce errors, save infrastructure cost, or speed up delivery for teammates? Share a concrete number if you have one.",
  },
  {
    key: "collaboration_win",
    checkMissing: () => true,
    question: () =>
      "What cross-team launch or customer-facing milestone are you proudest of from the past 12 months?",
  },
];

export function selectNextQuestion(
  masterProfile: JSONResume,
  answeredKeys: string[]
): { signalKey: string; question: string } | null {
  if (answeredKeys.length >= 5) return null;
  const answered = new Set(answeredKeys);

  for (const item of QUESTION_PROMPTS) {
    if (!answered.has(item.key) && item.checkMissing(masterProfile)) {
      return { signalKey: item.key, question: item.question(masterProfile) };
    }
  }
  for (const item of QUESTION_PROMPTS) {
    if (!answered.has(item.key)) {
      return { signalKey: item.key, question: item.question(masterProfile) };
    }
  }
  return null;
}

/**
 * Produces 2-3 evidence-backed candidate bullets from conversation turns.
 * Never persists anything until the user explicitly accepts individual bullets.
 */
export function synthesizeCandidateBullets(
  turns: ConversationTurn[],
  sourceId = "conversation:session"
): CandidateBullet[] {
  const validTurns = turns.filter((t) => t.answer.trim().length >= 3);
  if (validTurns.length === 0) return [];

  const candidates: CandidateBullet[] = [];
  const metricTurn = validTurns[0]!;
  const scaleTurn = validTurns[1];
  const techTurn = validTurns[2];

  const evidence: EvidenceRef = {
    sourceId,
    kind: "achievement",
    locator: `conversation:${metricTurn.signalKey}`,
  };

  candidates.push(
    CandidateBulletSchema.parse({
      bulletId: "conv-1",
      text: `${metricTurn.answer.trim()}${scaleTurn ? ` (${scaleTurn.answer.trim()})` : ""}.`,
      verifiedBy: "user_conversation",
      evidence,
      accepted: false,
    })
  );

  if (scaleTurn || techTurn) {
    const secondText = techTurn
      ? `Owned ${techTurn.answer.trim()} to deliver ${metricTurn.answer.trim()}.`
      : `Operated at ${scaleTurn!.answer.trim()} scale while delivering ${metricTurn.answer.trim()}.`;
    candidates.push(
      CandidateBulletSchema.parse({
        bulletId: "conv-2",
        text: secondText,
        verifiedBy: "user_conversation",
        evidence: {
          sourceId,
          kind: "achievement",
          locator: `conversation:${(techTurn ?? scaleTurn)!.signalKey}`,
        },
        accepted: false,
      })
    );
  }

  if (validTurns.length >= 4) {
    const fourth = validTurns[3]!;
    candidates.push(
      CandidateBulletSchema.parse({
        bulletId: "conv-3",
        text: fourth.answer.trim(),
        verifiedBy: "user_conversation",
        evidence: {
          sourceId,
          kind: "achievement",
          locator: `conversation:${fourth.signalKey}`,
        },
        accepted: false,
      })
    );
  }

  return candidates;
}
