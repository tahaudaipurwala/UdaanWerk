import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/sections/Nav";
import { Footer } from "@/components/sections/Footer";
import { Button } from "@/components/ui/Button";
import { TEMPLATE_REGISTRY } from "@/lib/templates/registry";
import { SEO_COPY } from "@/lib/copy/seo";

export const metadata: Metadata = {
  title: SEO_COPY.templates.title,
  description: SEO_COPY.templates.description,
  alternates: { canonical: "/templates" },
};

export default function TemplatesGalleryPage() {
  return (
    <div className="min-h-screen bg-surface text-ink">
      <Nav />
      <main id="main-content" className="mx-auto max-w-[1200px] px-6 py-16 md:px-10 md:py-24">
        <header className="max-w-[700px]">
          <h1 className="text-[36px] font-bold leading-[1.1] tracking-[-0.02em] text-ink md:text-[48px]">
            {SEO_COPY.templates.heading}
          </h1>
          <p className="mt-4 text-lg text-muted">{SEO_COPY.templates.subheading}</p>
        </header>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {TEMPLATE_REGISTRY.map((tpl) => (
            <article
              key={tpl.id}
              className="flex flex-col justify-between rounded-[16px] border border-border bg-surface p-6 shadow-[var(--shadow-card)]"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
                    {tpl.category}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      tpl.atsFriendly
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    {tpl.atsFriendly
                      ? SEO_COPY.templates.atsBadge
                      : SEO_COPY.templates.nonAtsBadge}
                  </span>
                </div>

                <h2 className="mt-4 text-xl font-bold text-ink">
                  <Link href={`/templates/${tpl.id}`} className="hover:underline">
                    {tpl.name}
                  </Link>
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {tpl.description}
                </p>
              </div>

              <div className="mt-6 flex items-center gap-3">
                <Button href={`/templates/${tpl.id}`} variant="outline" size="sm">
                  Preview
                </Button>
                <Button href={`/generate?template=${tpl.id}`} variant="primary" size="sm">
                  {SEO_COPY.templates.useTemplateCta}
                </Button>
              </div>
            </article>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
