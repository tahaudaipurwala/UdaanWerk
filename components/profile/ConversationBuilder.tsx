"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, MessageSquare, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MILESTONE8_COPY } from "@/lib/copy/milestone8";
import type { JSONResume } from "@/lib/assembler/types";
import {
  selectNextQuestion,
  synthesizeCandidateBullets,
  type CandidateBullet,
  type ConversationTurn,
} from "@/lib/pipeline/conversation";
import { acceptConversationBullet } from "@/app/(app)/onboard/conversation/actions";

export function ConversationBuilder({
  masterProfile,
  dailyLimitReached,
}: {
  masterProfile: JSONResume;
  dailyLimitReached: boolean;
}) {
  const copy = MILESTONE8_COPY.conversation;
  const [turns, setTurns] = useState<ConversationTurn[]>([]);
  const [input, setInput] = useState("");
  const [candidates, setCandidates] = useState<CandidateBullet[]>([]);
  const [acceptedIds, setAcceptedIds] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  const answeredKeys = turns.map((t) => t.signalKey);
  const currentQ = selectNextQuestion(masterProfile, answeredKeys);

  const handleAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentQ || input.trim().length < 3) return;
    const nextTurns = [
      ...turns,
      {
        signalKey: currentQ.signalKey,
        question: currentQ.question,
        answer: input.trim(),
      },
    ];
    setTurns(nextTurns);
    setInput("");

    if (nextTurns.length >= 4 || !selectNextQuestion(masterProfile, nextTurns.map((t) => t.signalKey))) {
      setCandidates(synthesizeCandidateBullets(nextTurns));
    }
  };

  const handleGenerateNow = () => {
    if (turns.length === 0) return;
    setCandidates(synthesizeCandidateBullets(turns));
  };

  const handleAccept = (bullet: CandidateBullet, editedText: string) => {
    startTransition(async () => {
      const res = await acceptConversationBullet({
        text: editedText,
        signalKey: bullet.evidence.locator.replace("conversation:", ""),
      });
      if (res.success) {
        setAcceptedIds((prev) => [...prev, bullet.bulletId]);
      }
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Chat Pane */}
      <div className="space-y-4 lg:col-span-8">
        {dailyLimitReached && (
          <div role="alert" className="rounded-[12px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {copy.rateLimitNotice}
          </div>
        )}

        <div className="space-y-3 rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
          {turns.map((t, idx) => (
            <div key={idx} className="space-y-2 border-b border-border/60 pb-3 last:border-0">
              <p className="text-xs font-semibold text-brand">{t.question}</p>
              <p className="rounded-[12px] bg-surface-alt px-3.5 py-2 text-sm text-ink">
                {t.answer}
              </p>
            </div>
          ))}

          {currentQ && candidates.length === 0 && !dailyLimitReached && (
            <form onSubmit={handleAnswer} className="space-y-3 pt-2">
              <p className="flex items-start gap-2 text-sm font-semibold text-ink">
                <MessageSquare aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <span>{currentQ.question}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  required
                  minLength={3}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={copy.answerPlaceholder}
                  className="h-10 min-w-0 flex-1 rounded-[12px] border border-border bg-surface px-3.5 text-sm text-ink focus:border-brand"
                />
                <Button type="submit" variant="primary" size="sm">
                  <Send aria-hidden="true" className="h-4 w-4" />
                  {copy.sendButton}
                </Button>
                {turns.length >= 2 && (
                  <Button type="button" variant="outline" size="sm" onClick={handleGenerateNow}>
                    {copy.finishButton}
                  </Button>
                )}
              </div>
            </form>
          )}
        </div>

        {candidates.length > 0 && (
          <div className="space-y-3 rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
              {copy.candidatesHeading}
            </h2>
            {candidates.map((c, idx) => {
              const isAccepted = acceptedIds.includes(c.bulletId);
              return (
                <CandidateBulletRow
                  key={c.bulletId}
                  bullet={c}
                  index={idx}
                  accepted={isAccepted}
                  disabled={isPending}
                  onAccept={handleAccept}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Persistent Profile So Far Side Panel */}
      <aside className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] lg:col-span-4">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">
          {copy.sidePanelTitle}
        </h2>
        <p className="mt-2 text-base font-bold text-ink">
          {masterProfile.basics.name || "Candidate"}
        </p>
        <p className="text-xs text-muted">{masterProfile.basics.label}</p>
        <dl className="mt-4 space-y-2 text-xs">
          <div className="flex justify-between">
            <dt className="text-muted">Work entries</dt>
            <dd className="font-semibold text-ink">{masterProfile.work.length}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Projects</dt>
            <dd className="font-semibold text-ink">{masterProfile.projects.length}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Achievements</dt>
            <dd className="font-semibold text-ink">
              {masterProfile.awards.length + acceptedIds.length}
            </dd>
          </div>
        </dl>
      </aside>
    </div>
  );
}

function CandidateBulletRow({
  bullet,
  index,
  accepted,
  disabled,
  onAccept,
}: {
  bullet: CandidateBullet;
  index: number;
  accepted: boolean;
  disabled: boolean;
  onAccept: (b: CandidateBullet, edited: string) => void;
}) {
  const [text, setText] = useState(bullet.text);
  const copy = MILESTONE8_COPY.conversation;

  return (
    <div className="space-y-2 rounded-[12px] border border-border bg-surface-alt/50 p-3">
      <textarea
        rows={2}
        value={text}
        disabled={accepted}
        onChange={(e) => setText(e.target.value)}
        aria-label={`Candidate bullet ${index + 1}`}
        className="w-full rounded-[10px] border border-border bg-surface p-2.5 text-sm text-ink focus:border-brand"
      />
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] text-muted">
          {bullet.verifiedBy} · {bullet.evidence.locator}
        </span>
        {accepted ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
            <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
            {copy.acceptedBadge}
          </span>
        ) : (
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={disabled}
            onClick={() => onAccept(bullet, text)}
          >
            {copy.acceptButton}
          </Button>
        )}
      </div>
    </div>
  );
}
