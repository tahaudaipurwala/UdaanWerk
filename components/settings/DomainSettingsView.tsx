"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Globe } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MILESTONE9_COPY } from "@/lib/copy/milestone9";
import { saveCustomDomain, verifyCustomDomain } from "@/app/(app)/settings/domain/actions";

interface DomainRow {
  id: string;
  domain: string;
  slug: string;
  verified: boolean;
}

export function DomainSettingsView({ domains }: { domains: DomainRow[] }) {
  const copy = MILESTONE9_COPY.domain;
  const [domain, setDomain] = useState("");
  const [slug, setSlug] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      const res = await saveCustomDomain({ domain, slug });
      if (!res.success) setMsg(res.error ?? "Failed to save domain.");
      else {
        setDomain("");
        setSlug("");
      }
    });
  };

  const handleVerify = (id: string) => {
    setMsg(null);
    startTransition(async () => {
      const res = await verifyCustomDomain(id);
      if (!res.verified) setMsg(res.reason ?? "DNS CNAME not found yet.");
    });
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSave}
        className="flex flex-wrap items-end gap-3 rounded-[16px] border border-border bg-surface p-4 shadow-[var(--shadow-card)]"
      >
        <input
          type="text"
          required
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          placeholder={copy.domainPlaceholder}
          className="h-10 flex-1 rounded-[12px] border border-border bg-surface px-3.5 text-sm text-ink"
        />
        <input
          type="text"
          required
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          placeholder={copy.slugPlaceholder}
          className="h-10 w-[180px] rounded-[12px] border border-border bg-surface px-3.5 text-sm text-ink"
        />
        <Button type="submit" variant="primary" size="sm" disabled={isPending}>
          {copy.addButton}
        </Button>
      </form>

      <p className="text-xs text-muted">
        Add a CNAME record pointing your subdomain to <code>{copy.cnameTarget}</code>.
      </p>

      {msg && <p role="alert" className="text-sm font-medium text-accent-600">{msg}</p>}

      <div className="space-y-3">
        {domains.map((d) => (
          <div
            key={d.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-border bg-surface p-4 shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center gap-2.5">
              <Globe aria-hidden="true" className="h-4 w-4 text-brand" />
              <div>
                <p className="text-sm font-bold text-ink">{d.domain}</p>
                <p className="text-xs text-muted">/r/{d.slug}</p>
              </div>
            </div>
            {d.verified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                Verified
              </span>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => handleVerify(d.id)}
              >
                {copy.verifyButton}
              </Button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
