"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MILESTONE8_COPY } from "@/lib/copy/milestone8";
import { optimizeLinkedInProfile } from "@/lib/pipeline/linkedin-optimizer";
import type {
  DraftResume,
  IndustryContextOutput,
  JobSignalOutput,
} from "@/lib/pipeline/schemas";

export function LinkedInOptimizerView({
  draft,
  jobSignals,
  industryCtx,
  validSourceIds,
}: {
  draft: DraftResume;
  jobSignals: JobSignalOutput;
  industryCtx: IndustryContextOutput;
  validSourceIds: string[];
}) {
  const copy = MILESTONE8_COPY.linkedinOptimizer;
  const [originalHeadline, setOriginalHeadline] = useState(draft.basics.label);
  const [originalAbout, setOriginalAbout] = useState(draft.basics.summary);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const validSet = useMemo(() => new Set(validSourceIds), [validSourceIds]);

  const result = useMemo(
    () =>
      optimizeLinkedInProfile({
        currentHeadline: originalHeadline,
        currentAbout: originalAbout,
        targetRoleFamily: jobSignals.roleFamily,
        draft,
        jobSignals,
        industryCtx,
        validSourceIds: validSet,
      }),
    [originalHeadline, originalAbout, jobSignals, draft, industryCtx, validSet]
  );

  const handleCopy = async (key: string, text: string) => {
    if (result.unresolved) return;
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] md:grid-cols-2">
        <div>
          <label htmlFor="li-orig-hl" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">
            {copy.originalHeadlineLabel}
          </label>
          <input
            id="li-orig-hl"
            type="text"
            value={originalHeadline}
            onChange={(e) => setOriginalHeadline(e.target.value)}
            className="h-10 w-full rounded-[12px] border border-border bg-surface px-3.5 text-sm text-ink focus:border-brand"
          />
        </div>
        <div>
          <label htmlFor="li-orig-about" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">
            {copy.originalAboutLabel}
          </label>
          <textarea
            id="li-orig-about"
            rows={2}
            value={originalAbout}
            onChange={(e) => setOriginalAbout(e.target.value)}
            className="w-full rounded-[12px] border border-border bg-surface p-3 text-sm text-ink focus:border-brand resize-y"
          />
        </div>
      </div>

      {result.unresolved && (
        <div role="alert" className="flex items-center gap-2 rounded-[12px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span>{copy.blockedNotice}</span>
        </div>
      )}

      <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          {copy.headlinesHeading}
        </h2>
        {result.headlines.map((hl, idx) => (
          <div key={idx} className="flex items-center justify-between gap-3 rounded-[12px] border border-border bg-surface-alt/50 p-3 text-sm">
            <span className="text-ink">{hl}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={result.unresolved}
              onClick={() => handleCopy(`hl-${idx}`, hl)}
            >
              {copiedKey === `hl-${idx}` ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedKey === `hl-${idx}` ? copy.copiedButton : copy.copyButton}
            </Button>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] space-y-3 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
              {copy.aboutHeading}
            </h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={result.unresolved}
              onClick={() => handleCopy("about", result.about)}
            >
              {copiedKey === "about" ? copy.copiedButton : copy.copyButton}
            </Button>
          </div>
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-ink">
            {result.about}
          </pre>
        </div>

        <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] space-y-3 lg:col-span-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            {copy.diffHeading}
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {result.diff.addedKeywords.length === 0 ? (
              <span className="text-xs text-muted">All top keywords already present.</span>
            ) : (
              result.diff.addedKeywords.map((kw) => (
                <span key={kw} className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  + {kw}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          {copy.experienceHeading}
        </h2>
        {result.experience.map((exp, i) => (
          <div key={i} className="space-y-2 border-b border-border/60 pb-3 last:border-0">
            <p className="text-sm font-bold text-ink">
              {exp.position} — {exp.company}
            </p>
            <ul className="space-y-1.5 text-sm text-ink">
              {exp.bullets.map((b) => (
                <li key={b.bulletId} className="flex items-start justify-between gap-3">
                  <span>• {b.text}</span>
                  <span className="shrink-0 font-mono text-[11px] text-muted">
                    {b.evidence.kind}:{b.evidence.locator}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
