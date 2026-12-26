"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MILESTONE13_COPY } from "@/lib/copy/milestone13";

export function PricingSection() {
  const [annual, setAnnual] = useState(false);
  const copy = MILESTONE13_COPY.pricing;

  return (
    <div className="space-y-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="group"
          aria-label="Billing interval"
          className="inline-flex rounded-full border border-border bg-surface-alt p-1"
        >
          <button
            type="button"
            aria-pressed={!annual}
            onClick={() => setAnnual(false)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              !annual ? "bg-brand text-surface" : "text-muted hover:text-ink"
            }`}
          >
            {copy.monthlyLabel}
          </button>
          <button
            type="button"
            aria-pressed={annual}
            onClick={() => setAnnual(true)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              annual ? "bg-brand text-surface" : "text-muted hover:text-ink"
            }`}
          >
            {copy.annualLabel}
          </button>
        </div>

        <Link href="/examples" className="text-sm font-semibold text-brand hover:underline">
          {copy.examplesLinkLabel}
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {copy.tiers.map((tier) => (
          <article
            key={tier.id}
            className={`flex flex-col justify-between rounded-[16px] border p-6 shadow-[var(--shadow-card)] ${
              tier.id === "pro"
                ? "border-brand bg-brand/[0.03]"
                : "border-border bg-surface"
            }`}
          >
            <div>
              <h2 className="text-xl font-bold text-ink">{tier.name}</h2>
              <p className="mt-1 text-xs font-medium text-muted">{tier.audience}</p>

              <p className="mt-5 text-3xl font-bold text-ink">
                {annual ? tier.annualPrice : tier.monthlyPrice}
              </p>

              <ul className="mt-6 space-y-2.5 text-sm text-ink">
                {tier.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8">
              <Button
                href={tier.ctaHref}
                variant={tier.id === "pro" ? "primary" : "outline"}
                size="md"
                className="w-full"
              >
                {tier.ctaLabel}
              </Button>
            </div>
          </article>
        ))}
      </div>

      <section aria-labelledby="pricing-faq-heading" className="space-y-4">
        <h2 id="pricing-faq-heading" className="text-2xl font-bold text-ink">
          Pricing FAQ
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {copy.faqs.map((f) => (
            <div
              key={f.question}
              className="rounded-[16px] border border-border bg-surface-alt/60 p-5"
            >
              <h3 className="text-sm font-bold text-ink">{f.question}</h3>
              <p className="mt-1.5 text-sm text-muted">{f.answer}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
