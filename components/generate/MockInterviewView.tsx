"use client";

import { useRef, useState, useTransition } from "react";
import { Mic, Save, Square } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MILESTONE8_COPY } from "@/lib/copy/milestone8";
import type { MockQuestion } from "@/lib/pipeline/mock-interview";
import { savePracticeNote } from "@/app/(app)/generate/[id]/interview/actions";

export function MockInterviewView({
  generationId,
  questions,
  initialNotes,
}: {
  generationId: string;
  questions: MockQuestion[];
  initialNotes: Record<string, string>;
}) {
  const copy = MILESTONE8_COPY.mockInterview;
  const [selectedId, setSelectedId] = useState(questions[0]?.id ?? "");
  const [notesMap, setNotesMap] = useState<Record<string, string>>(initialNotes);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const [isPending, startTransition] = useTransition();

  const active = questions.find((q) => q.id === selectedId) ?? questions[0]!;
  const currentNote = notesMap[active.id] ?? "";

  const handleSave = () => {
    startTransition(async () => {
      const res = await savePracticeNote({
        generationId,
        questionId: active.id,
        notes: currentNote,
      });
      if (res.success) {
        setSavedId(active.id);
        setTimeout(() => setSavedId(null), 1600);
      }
    });
  };

  const toggleRecording = async () => {
    if (isRecording) {
      recorderRef.current?.stop();
      setIsRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (ev) => chunks.push(ev.data);
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: "audio/webm" });
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      rec.start();
      recorderRef.current = rec;
      setIsRecording(true);
    } catch {
      // Mic denied or unavailable
    }
  };

  return (
    <div className="space-y-4">
      <p className="rounded-[12px] border border-border bg-surface-alt/70 px-4 py-2.5 text-xs font-medium text-muted">
        {copy.disclaimer}
      </p>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: 8 questions */}
        <div className="space-y-2.5 lg:col-span-5">
          {questions.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => setSelectedId(q.id)}
              className={`w-full rounded-[14px] border p-3.5 text-left transition-colors ${
                q.id === active.id
                  ? "border-brand bg-brand/5"
                  : "border-border bg-surface hover:border-ink/25"
              }`}
            >
              <span className="text-[11px] font-bold uppercase tracking-wide text-brand">
                {copy.categories[q.category]}
              </span>
              <p className="mt-1 text-sm font-medium text-ink">{q.question}</p>
            </button>
          ))}
        </div>

        {/* Right: Probed evidence + private answer notes */}
        <div className="space-y-4 rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] lg:col-span-7">
          <div>
            <span className="text-xs font-bold uppercase tracking-wide text-brand">
              {copy.categories[active.category]}
            </span>
            <h2 className="mt-1 text-lg font-bold text-ink">{active.question}</h2>
          </div>

          <div className="rounded-[12px] border border-border bg-surface-alt/60 p-3.5 text-xs space-y-1">
            <p className="font-semibold uppercase text-muted">{copy.probedLabel}</p>
            <p className="text-ink">{active.probedBulletTexts.join(" ")}</p>
            <p className="font-mono text-[11px] text-muted">
              {copy.evidenceLabel}:{" "}
              {active.evidenceRefs.map((e) => `${e.kind}:${e.locator}`).join(", ")}
            </p>
          </div>

          <div>
            <label htmlFor="interview-notes" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">
              {copy.notesLabel}
            </label>
            <textarea
              id="interview-notes"
              rows={7}
              value={currentNote}
              onChange={(e) =>
                setNotesMap((prev) => ({ ...prev, [active.id]: e.target.value }))
              }
              placeholder={copy.notesPlaceholder}
              className="w-full rounded-[12px] border border-border bg-surface p-3.5 text-sm text-ink focus:border-brand resize-y"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={toggleRecording}
              >
                {isRecording ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                {isRecording ? copy.stopAudioButton : copy.recordAudioButton}
              </Button>
              {audioUrl && <audio controls src={audioUrl} className="h-8" />}
            </div>

            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={isPending}
              onClick={handleSave}
            >
              <Save aria-hidden="true" className="h-4 w-4" />
              {savedId === active.id ? copy.savedLabel : copy.saveNotesButton}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
