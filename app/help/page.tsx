import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/sections/Nav";
import { Footer } from "@/components/sections/Footer";
import { HELP_ARTICLES } from "@/lib/help/articles";

export const metadata: Metadata = {
  title: "Help Center | UdaanWerk",
  description: "12 guides covering provenance, ATS scoring, BYOK privacy, Ollama mode, and billing.",
  alternates: { canonical: "/help" },
};

export default function HelpIndexPage() {
  return (
    <div className="min-h-screen bg-surface text-ink">
      <Nav />
      <main id="main-content" className="mx-auto max-w-[1100px] px-6 py-16 md:px-10">
        <h1 className="text-[36px] font-bold tracking-[-0.02em] text-ink">Help Center</h1>
        <p className="mt-2 text-base text-muted">
          Support: support@udaanwerk.com · 48-hour response SLA.
        </p>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {HELP_ARTICLES.map((art) => (
            <Link
              key={art.slug}
              href={`/help/${art.slug}`}
              className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] hover:border-ink/25"
            >
              <h2 className="text-base font-bold text-ink">{art.title}</h2>
              <p className="mt-2 text-xs leading-relaxed text-muted">{art.summary}</p>
            </Link>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
