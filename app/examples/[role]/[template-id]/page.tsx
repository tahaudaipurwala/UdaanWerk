import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { Nav } from "@/components/sections/Nav";
import { Footer } from "@/components/sections/Footer";
import { Button } from "@/components/ui/Button";
import { buildRoleExampleSamples, getExampleRoleBySlug } from "@/lib/examples/roles";
import { getTemplateById } from "@/lib/templates/registry";
import {
  buildProgrammaticPageContent,
  getProgrammaticCombinations,
} from "@/lib/seo/programmatic";
import { SITE_META } from "@/lib/content";

export function generateStaticParams() {
  return getProgrammaticCombinations().map((c) => ({
    role: c.role.slug,
    "template-id": c.template.id,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ role: string; "template-id": string }>;
}): Promise<Metadata> {
  const { role: roleSlug, "template-id": templateId } = await params;
  const role = getExampleRoleBySlug(roleSlug);
  const template = getTemplateById(templateId);
  if (!role || !template) return {};

  const content = buildProgrammaticPageContent(role, template);

  return {
    title: `${role.title} Resume (${template.name} Template) | UdaanWerk`,
    description: `${role.title} resume example formatted with ${template.name}. Verified proof-of-work bullets, ATS keywords (${content.keywords.slice(0, 3).join(", ")}), and parse check.`,
    alternates: { canonical: content.canonicalPath },
  };
}

export default async function RoleTemplateExamplePage({
  params,
}: {
  params: Promise<{ role: string; "template-id": string }>;
}) {
  const { role: roleSlug, "template-id": templateId } = await params;
  const role = getExampleRoleBySlug(roleSlug);
  const template = getTemplateById(templateId);
  if (!role || !template) notFound();

  const content = buildProgrammaticPageContent(role, template);
  const { draft, atsScore } = await buildRoleExampleSamples(role);
  const renderedHtml = template.renderHtml(draft, role.regionMode);

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: content.faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };

  const articleLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: `${role.title} Resume Example in ${template.name}`,
    author: { "@type": "Organization", name: SITE_META.name },
    publisher: { "@type": "Organization", name: SITE_META.name },
    mainEntityOfPage: `${SITE_META.url}${content.canonicalPath}`,
  };

  return (
    <div className="min-h-screen bg-surface text-ink">
      <Nav />
      <main id="main-content" className="mx-auto max-w-[1200px] px-6 py-12 md:px-10 md:py-20">
        <div className="flex flex-wrap items-center gap-4 text-sm text-muted">
          <Link
            href={`/examples/${role.slug}`}
            className="inline-flex items-center gap-1.5 font-medium hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All {role.title} examples
          </Link>
          <span>·</span>
          <Link href={`/templates/${template.id}`} className="font-medium hover:text-ink">
            About {template.name} template
          </Link>
        </div>

        <header className="mt-6 max-w-[820px]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-border bg-surface-alt px-3 py-1 text-xs font-semibold text-brand">
              ATS Score: {atsScore}/100
            </span>
            <span className="rounded-full border border-border bg-surface-alt px-3 py-1 text-xs font-medium text-muted">
              {content.wordCount} words · Flesch {content.fleschScore}
            </span>
          </div>
          <h1 className="mt-4 text-[32px] font-bold leading-[1.1] tracking-[-0.02em] text-ink md:text-[44px]">
            {role.title} Resume Example — {template.name}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted">{content.annotation}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button href={`/generate?template=${template.id}`} variant="primary" size="md">
              Use {template.name} for {role.title}
            </Button>
            <Button href="/ats-score" variant="outline" size="md">
              Test your resume with Free ATS Score
            </Button>
          </div>
        </header>

        <section className="mt-10 grid gap-8 lg:grid-cols-12">
          <div className="rounded-[16px] border border-border bg-surface p-4 shadow-[var(--shadow-card)] lg:col-span-7">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-bold text-ink">{template.name} Preview</span>
              <span className="text-xs text-muted">
                {template.atsFriendly ? "ATS-first layout" : "Two-column layout"}
              </span>
            </div>
            <iframe
              title={`${role.title} sample in ${template.name}`}
              srcDoc={renderedHtml}
              className="h-[620px] w-full rounded-[10px] border border-border bg-white"
            />
          </div>

          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-[16px] border border-border bg-surface-alt/50 p-6">
              <h2 className="text-lg font-bold text-ink">Verified {role.title} Bullets</h2>
              <ul className="mt-3 space-y-2.5 text-sm text-muted">
                {content.roleBullets.map((b) => (
                  <li key={b} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[16px] border border-border bg-surface p-6">
              <h2 className="text-lg font-bold text-ink">Target ATS Keywords</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {content.keywords.map((kw) => (
                  <span
                    key={kw}
                    className="rounded-full border border-border bg-surface-alt px-3 py-1 text-xs font-medium text-ink"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="mt-12 space-y-8 max-w-[860px]">
          {content.sections.map((sec) => (
            <div key={sec.heading}>
              <h2 className="text-2xl font-bold text-ink">{sec.heading}</h2>
              <p className="mt-3 text-base leading-relaxed text-muted">{sec.body}</p>
            </div>
          ))}
        </section>

        <section className="mt-12 rounded-[16px] border border-border bg-surface-alt/40 p-6 max-w-[860px]">
          <h2 className="text-xl font-bold text-ink">Frequently Asked Questions</h2>
          <dl className="mt-4 space-y-4">
            {content.faqs.map((f) => (
              <div key={f.question}>
                <dt className="text-sm font-bold text-ink">{f.question}</dt>
                <dd className="mt-1 text-sm text-muted">{f.answer}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
      <Footer />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />
    </div>
  );
}
