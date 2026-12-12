import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, AlertTriangle } from "lucide-react";
import { Nav } from "@/components/sections/Nav";
import { Footer } from "@/components/sections/Footer";
import { Button } from "@/components/ui/Button";
import { getTemplateById, TEMPLATE_REGISTRY } from "@/lib/templates/registry";
import { SEO_COPY } from "@/lib/copy/seo";
import { SITE_META } from "@/lib/content";
import { EXAMPLE_ROLES, buildRoleExampleSamples } from "@/lib/examples/roles";

export function generateStaticParams() {
  return TEMPLATE_REGISTRY.map((t) => ({ id: t.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const tpl = getTemplateById(id);
  if (!tpl) return {};
  return {
    title: `${tpl.name} Resume Template | UdaanWerk`,
    description: tpl.description,
    alternates: { canonical: `/templates/${tpl.id}` },
  };
}

export default async function TemplateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const tpl = getTemplateById(id);
  if (!tpl) notFound();

  const sampleRole = EXAMPLE_ROLES[0]!;
  const { draft } = await buildRoleExampleSamples(sampleRole);
  const previewHtml = tpl.renderHtml(draft, tpl.regions[0] ?? "us_uk");

  const creativeWorkLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: `${tpl.name} Resume Template`,
    description: tpl.description,
    url: `${SITE_META.url}/templates/${tpl.id}`,
    creator: {
      "@type": "Organization",
      name: SITE_META.name,
      url: SITE_META.url,
    },
  };

  return (
    <div className="min-h-screen bg-surface text-ink">
      <Nav />
      <main id="main-content" className="mx-auto max-w-[1200px] px-6 py-12 md:px-10 md:py-20">
        <Link
          href="/templates"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {SEO_COPY.templates.backToAll}
        </Link>

        <div className="mt-6 grid gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <h1 className="text-[32px] font-bold leading-[1.1] tracking-[-0.02em] text-ink md:text-[40px]">
              {tpl.name}
            </h1>
            <p className="text-base leading-relaxed text-muted">{tpl.description}</p>

            {!tpl.atsFriendly && (
              <div className="flex items-start gap-2.5 rounded-[12px] border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{SEO_COPY.templates.nonAtsWarning}</span>
              </div>
            )}

            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
                {SEO_COPY.templates.bestForHeading}
              </h2>
              <ul className="mt-3 space-y-2 text-sm text-ink">
                {tpl.bestFor.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
                {SEO_COPY.templates.atsStatementHeading}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{tpl.atsStatement}</p>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button href={`/generate?template=${tpl.id}`} variant="primary" size="lg">
                {SEO_COPY.templates.useTemplateCta}
              </Button>
              <Button href="/examples" variant="outline" size="lg">
                {SEO_COPY.examples.browseTemplatesCta.replace("all 8 templates", "20 role examples")}
              </Button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
              {SEO_COPY.templates.previewLabel}
            </p>
            <div className="overflow-hidden rounded-[16px] border border-border bg-surface shadow-[var(--shadow-card)]">
              <iframe
                title={`${tpl.name} preview`}
                srcDoc={previewHtml}
                className="h-[680px] w-full bg-white"
              />
            </div>
          </div>
        </div>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(creativeWorkLd) }}
        />
      </main>
      <Footer />
    </div>
  );
}
