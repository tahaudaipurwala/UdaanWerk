import Link from "next/link";
import { Code2, CreditCard, Globe, ShieldCheck, Building2 } from "lucide-react";
import { EMPTY_STATES, SETTINGS_PRIVACY_CARD } from "@/lib/app-content";

export default function SettingsPage() {
  const links = [
    { href: "/settings/billing", label: "Billing & Plan", icon: CreditCard },
    { href: "/settings/privacy", label: "Privacy & Local Ollama Mode", icon: ShieldCheck },
    { href: "/settings/domain", label: "Custom Domain Microsite", icon: Globe },
    { href: "/settings/developer", label: "Developer API & Webhooks", icon: Code2 },
    { href: "/org", label: "Coach / Campus Organization Mode", icon: Building2 },
  ];

  return (
    <section aria-labelledby="settings-heading" className="space-y-6">
      <h1
        id="settings-heading"
        className="text-[28px] leading-[1.15] font-bold tracking-[-0.02em] text-ink md:text-[32px]"
      >
        {EMPTY_STATES.settings.pageTitle}
      </h1>

      <div className="grid gap-4 sm:grid-cols-2">
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] transition-colors hover:border-ink/25"
            >
              <Icon aria-hidden="true" className="h-5 w-5 text-brand" />
              <span className="text-sm font-semibold text-ink">{item.label}</span>
            </Link>
          );
        })}
      </div>

      <div className="rounded-[16px] border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
        <h2 className="text-base font-bold text-ink">{SETTINGS_PRIVACY_CARD.heading}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {SETTINGS_PRIVACY_CARD.description}
        </p>
      </div>
    </section>
  );
}
