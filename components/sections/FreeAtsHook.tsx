"use client";

import { useState } from "react";
import { FileCheck2, Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SEO_COPY } from "@/lib/copy/seo";

interface FreeAtsResult {
  atsScore: number;
  missingKeywords: string[];
  extractedParserPreview: {
    sectionsDetected: string[];
  };
  tokenUsage: {
    llmCalls: number;
  };
}

export function FreeAtsHook() {
  const [file, setFile] = useState<File | null>(null);
  const [jdText, setJdText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FreeAtsResult | null>(null);

  const copy = SEO_COPY.freeAtsHook;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      if (jdText.trim()) fd.append("jdText", jdText.trim());

      const res = await fetch("/api/free-ats-score", {
        method: "POST",
        body: fd,
      });
      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.error ?? "Could not score PDF.");
      }
      setResult(body as FreeAtsResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not score PDF.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-7 rounded-[16px] border border-border bg-surface/95 p-4 shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wide text-brand">
          {copy.heading}
        </p>
        <span className="text-[11px] font-medium text-muted">
          {copy.llmCallsLabel}
        </span>
      </div>
      <p className="mt-1 text-xs text-muted">{copy.subheading}</p>

      <form onSubmit={handleSubmit} className="mt-3 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] border border-border bg-surface-alt px-3 py-2 text-xs font-medium text-ink hover:border-ink/30">
            <Upload aria-hidden="true" className="h-3.5 w-3.5 text-brand" />
            <span className="max-w-[180px] truncate">
              {file ? file.name : copy.pdfInputLabel}
            </span>
            <input
              type="file"
              accept="application/pdf"
              className="sr-only"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </label>
          <Button type="submit" variant="outline" size="sm" disabled={!file || loading}>
            {loading && <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />}
            {loading ? copy.checkingButton : copy.checkButton}
          </Button>
        </div>

        <input
          type="text"
          value={jdText}
          onChange={(e) => setJdText(e.target.value)}
          placeholder={copy.jdPlaceholder}
          aria-label={copy.jdPlaceholder}
          className="h-9 w-full rounded-[10px] border border-border bg-surface px-3 text-xs text-ink placeholder:text-muted/60 focus:border-brand"
        />
      </form>

      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-accent-600">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-3 space-y-2 rounded-[12px] border border-emerald-200 bg-emerald-50/60 p-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
              <FileCheck2 aria-hidden="true" className="h-4 w-4 text-success" />
              {copy.scoreLabel}
            </span>
            <span className="text-base font-bold text-brand">
              {result.atsScore}/100
            </span>
          </div>
          <p className="text-muted">
            {copy.sectionsDetectedLabel}:{" "}
            {result.extractedParserPreview.sectionsDetected.join(", ") || "—"}
          </p>
          {result.missingKeywords.length > 0 && (
            <p className="text-muted">
              {copy.missingKeywordsLabel}:{" "}
              {result.missingKeywords.slice(0, 5).join(", ")}
            </p>
          )}
          <Button href="/sign-in" variant="primary" size="sm" className="mt-1">
            {copy.upgradeCta}
          </Button>
        </div>
      )}
    </div>
  );
}
