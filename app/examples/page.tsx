import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/sections/Nav";
import { Footer } from "@/components/sections/Footer";
import { Button } from "@/components/ui/Button";
import { EXAMPLE_ROLES } from "@/lib/examples/roles";
import { SEO_COPY } from "@/lib/copy/seo";

export const metadata: Metadata = {
  title: SEO_COPY.examples.title,
  description: SEO_COPY.examples.description,
  alternates: { canonical: "/examples" },
};

export default function ExamplesIndexPage() {
  return (
    <div className="min-h-screen bg-surface text-ink">
      <Nav />
      <main id="main-content" className="mx-auto max-w-[1200px] px-6 py-16 md:px-10 md:py-24">
        <header className="max-w-[720px]">
          <h1 className="text-[36px] font-bold leading-[1.1] tracking-[-0.02em] text-ink md:text-[48px]">
            {SEO_COPY.examples.heading}
          </h1>
          <p className="mt-4 text-lg text-muted">{SEO_COPY.examples.subheading}</p>
        </header>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {EXAMPLE_ROLES.map((role) => (
            <Link
              key={role.slug}
              href={`/examples/${role.slug}`}
              className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:border-ink/25 motion-reduce:hover:translate-y-0"
            >
              <h2 className="text-base font-bold text-ink">{role.title}</h2>
              <p className="mt-1.5 text-xs text-muted">
                {role.regionMode.replace("_", " ").toUpperCase()} · 2 templates
              </p>
            </Link>
          ))}
        </div>

        <div className="mt-14 flex flex-wrap gap-4">
          <Button href="/generate" variant="primary" size="lg">
            {SEO_COPY.examples.buildYoursCta}
          </Button>
          <Button href="/templates" variant="outline" size="lg">
            {SEO_COPY.examples.browseTemplatesCta}
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  );
}
