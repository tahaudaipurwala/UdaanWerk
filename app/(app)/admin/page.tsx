import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { groupSupportThreadsByCategory } from "@/lib/admin/measurement";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const admin = createAdminClient();
  const { data: threads } = await admin
    .from("support_threads")
    .select("category")
    .limit(1000);

  const byCategory = groupSupportThreadsByCategory(threads ?? []);
  const navLinks = [
    { href: "/admin/weekly", label: "Monday Weekly Review" },
    { href: "/admin/cost", label: "LLM Cost & Cache Dashboard" },
    { href: "/admin/notes", label: "Session Observation Notes" },
    { href: "/admin/support", label: "Support Inbox" },
    { href: "/admin/feedback", label: "Feedback Categorizer" },
    { href: "/admin/funnel", label: "Onboarding Funnel & Friction" },
    { href: "/admin/conversion", label: "Conversion & Paywall Objections" },
    { href: "/admin/flags", label: "Feature Flags & LLM Costs" },
  ];

  return (
    <section className="space-y-6">
      <h1 className="text-[28px] font-bold tracking-[-0.02em] text-ink">
        Admin Measurement Home
      </h1>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {navLinks.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="rounded-[16px] border border-border bg-surface p-5 text-sm font-bold text-ink shadow-[var(--shadow-card)] hover:border-brand"
          >
            {l.label} →
          </Link>
        ))}
      </div>

      <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Support Threads by Category
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {byCategory.map((c) => (
            <div
              key={c.category}
              className="rounded-[12px] border border-border bg-surface-alt/60 p-3 text-center"
            >
              <p className="text-lg font-bold text-ink">{c.count}</p>
              <p className="text-xs text-muted">{c.category}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
