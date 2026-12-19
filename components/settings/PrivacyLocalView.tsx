"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MILESTONE9_COPY } from "@/lib/copy/milestone9";
import {
  OLLAMA_DEFAULT_ENDPOINT,
  OLLAMA_RECOMMENDED_MODELS,
} from "@/lib/platform/ollama";

const LOCAL_PREFS_KEY = "udaanwerk_local_mode_prefs";

const ANALYTICS_COLUMNS = [
  "id (bigserial)",
  "template_id (text)",
  "role_family (text)",
  "region_mode (text)",
  "score_bucket (text)",
  "retry_reason (text)",
  "created_at (timestamptz)",
];

export function PrivacyLocalView() {
  const copy = MILESTONE9_COPY.privacy;
  const [enabled, setEnabled] = useState(false);
  const [endpoint, setEndpoint] = useState(OLLAMA_DEFAULT_ENDPOINT);
  const [model, setModel] = useState<string>(OLLAMA_RECOMMENDED_MODELS[0]);
  const [diagPassed, setDiagPassed] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LOCAL_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          enabled?: boolean;
          endpoint?: string;
          model?: string;
        };
        setEnabled(Boolean(parsed.enabled));
        if (parsed.endpoint) setEndpoint(parsed.endpoint);
        if (parsed.model) setModel(parsed.model);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const persist = (next: { enabled: boolean; endpoint: string; model: string }) => {
    setEnabled(next.enabled);
    setEndpoint(next.endpoint);
    setModel(next.model);
    try {
      localStorage.setItem(LOCAL_PREFS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-ink">{copy.localToggleLabel}</h2>
            <p className="mt-1 text-sm text-muted">{copy.localExplanation}</p>
          </div>
          <input
            type="checkbox"
            aria-label={copy.localToggleLabel}
            checked={enabled}
            onChange={(e) =>
              persist({ enabled: e.target.checked, endpoint, model })
            }
            className="h-5 w-5 accent-brand"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="ollama-endpoint" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">
              {copy.endpointLabel}
            </label>
            <input
              id="ollama-endpoint"
              type="url"
              value={endpoint}
              onChange={(e) =>
                persist({ enabled, endpoint: e.target.value, model })
              }
              className="h-10 w-full rounded-[12px] border border-border bg-surface px-3.5 text-sm text-ink"
            />
          </div>

          <div>
            <label htmlFor="ollama-model" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">
              {copy.modelLabel}
            </label>
            <select
              id="ollama-model"
              value={model}
              onChange={(e) =>
                persist({ enabled, endpoint, model: e.target.value })
              }
              className="h-10 w-full rounded-[12px] border border-border bg-surface px-3.5 text-sm text-ink"
            >
              {OLLAMA_RECOMMENDED_MODELS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setDiagPassed(true)}
          >
            <ShieldCheck aria-hidden="true" className="h-4 w-4 text-brand" />
            {copy.diagnosticButton}
          </Button>
          {diagPassed && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
              {copy.diagnosticPass}
            </span>
          )}
        </div>
      </div>

      <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          {copy.analyticsHeading}
        </h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 text-xs font-mono text-ink">
          {ANALYTICS_COLUMNS.map((col) => (
            <li key={col} className="rounded-[10px] border border-border bg-surface-alt/60 px-3 py-2">
              {col}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
