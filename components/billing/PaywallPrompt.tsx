"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PAYWALL_MOMENTS, type PaywallMoment } from "@/lib/billing/paywall";
import { MILESTONE13_COPY } from "@/lib/copy/milestone13";

export function PaywallPrompt({
  moment,
  ctaLabel,
}: {
  moment: PaywallMoment;
  ctaLabel: string;
}) {
  const cfg = PAYWALL_MOMENTS[moment];
  const [askObjection, setAskObjection] = useState(false);
  const [saved, setSaved] = useState(false);

  const submitReason = async (reason: string) => {
    await fetch("/api/paywall/objection", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ moment, reason }),
    });
    setSaved(true);
  };

  return (
    <aside
      aria-label={cfg.title}
      className="rounded-[16px] border border-brand/30 bg-brand/[0.04] p-5 space-y-3"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-bold text-ink">{cfg.title}</h3>
        <span className="text-xs font-semibold text-brand">{cfg.priceLabel}</span>
      </div>

      <p className="text-sm text-muted">{cfg.whatYouLose}</p>

      <ul className="space-y-1.5 text-xs text-ink">
        {cfg.proBenefits.map((b) => (
          <li key={b} className="flex items-center gap-1.5">
            <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5 text-success" />
            <span>{b}</span>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button href="/settings/billing" variant="primary" size="sm">
          {ctaLabel}
        </Button>
        {!askObjection && !saved && (
          <button
            type="button"
            onClick={() => setAskObjection(true)}
            className="text-xs font-medium text-muted hover:text-ink underline"
          >
            {MILESTONE13_COPY.paywall.noThanksButton}
          </button>
        )}
      </div>

      {askObjection && !saved && (
        <div className="rounded-[12px] border border-border bg-surface p-3 space-y-2">
          <p className="text-xs font-semibold text-ink">
            {MILESTONE13_COPY.paywall.objectionTitle}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {MILESTONE13_COPY.paywall.objections.map((reason) => (
              <button
                key={reason}
                type="button"
                onClick={() => submitReason(reason)}
                className="rounded-full border border-border bg-surface-alt px-3 py-1 text-xs text-ink hover:border-brand"
              >
                {reason}
              </button>
            ))}
          </div>
        </div>
      )}

      {saved && (
        <p className="text-xs font-medium text-emerald-700">
          {MILESTONE13_COPY.paywall.objectionSaved}
        </p>
      )}
    </aside>
  );
}
