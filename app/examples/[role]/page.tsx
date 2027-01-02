import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, XCircle } from "lucide-react";
import { Nav } from "@/components/sections/Nav";
import { Footer } from "@/components/sections/Footer";
import { Button } from "@/components/ui/Button";
import {
  EXAMPLE_ROLES,
  buildRoleExampleSamples,
  getExampleRoleBySlug,
} from "@/lib/examples/roles";
import { getTemplateById, TEMPLATE_REGISTRY } from "@/lib/templates/registry";
import { PROGRAMMATIC_TEMPLATE_IDS } from "@/lib/seo/programmatic";
import { getAllBlogPosts } from "@/lib/blog/posts";
import { SEO_COPY } from "@/lib/copy/seo";
import { SITE_META } from "@/lib/content";

export function generateStaticParams() {
  return EXAMPLE_ROLES.map((r) => ({ role: r.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ role: string }>;
}): Promise<Metadata> {
  const { role: slug } = await params;
  const role = getExampleRoleBySlug(slug);
  if (!role) return {};
  return {
    title: `${role.title} Resume Example & ATS Guide | UdaanWerk`,
    description: `ATS-audited ${role.title} resume examples with verified proof-of-work bullets and common mistakes to avoid.`,
    alternates: { canonical: `/examples/${role.slug}` },
  };
}

export default async function RoleExamplePage({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { role: slug } = await params;
  const role = getExampleRoleBySlug(slug);
  if (!role) notFound();

  const { draft, atsScore } = await buildRoleExampleSamples(role);
  const templates = role.templateIds
    .map((id) => getTemplateById(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const articleLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: `${role.title} Resume Example & ATS Guide`,
    author: { "@type": "Organization", name: SITE_META.name },
    publisher: { "@type": "Organization", name: SITE_META.name },
    mainEntityOfPage: `${SITE_META.url}/examples/${role.slug}`,
  };

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: role.faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };

  return (
    <div className="min-h-screen bg-surface text-ink">
      <Nav />
      <main id="main-content" className="mx-auto max-w-[1200px] px-6 py-12 md:px-10 md:py-20">
        <Link
          href="/examples"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {SEO_COPY.examples.backToAll}
        </Link>

        <header className="mt-6 max-w-[760px]">
          <p className="inline-flex items-center rounded-full border border-border bg-surface-alt px-3 py-1 text-xs font-semibold text-brand">
            ATS Readiness Score: {atsScore}/100
          </p>
          <h1 className="mt-4 text-[32px] font-bold leading-[1.1] tracking-[-0.02em] text-ink md:text-[44px]">
            {role.title} Resume Examples
          </h1>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button href="/generate" variant="primary" size="md">
              {SEO_COPY.examples.buildYoursCta}
            </Button>
            <Button href="/templates" variant="outline" size="md">
              {SEO_COPY.examples.browseTemplatesCta}
            </Button>
            <Button href="/ats-score" variant="outline" size="md">
              Check your Free ATS Score
            </Button>
          </div>
        </header>

        <section className="mt-12 grid gap-8 lg:grid-cols-2">
          {templates.map((tpl) => {
            const html = tpl.renderHtml(draft, role.regionMode);
            return (
              <div key={tpl.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <Link
                    href={`/templates/${tpl.id}`}
                    className="text-sm font-bold text-ink hover:underline"
                  >
                    {tpl.name}
                  </Link>
                  <Link
                    href={`/generate?template=${tpl.id}`}
                    className="text-xs font-semibold text-brand hover:underline"
                  >
                    {SEO_COPY.templates.useTemplateCta}
                  </Link>
                </div>
                <div className="overflow-hidden rounded-[16px] border border-border bg-white shadow-[var(--shadow-card)]">
                  <iframe
                    title={`${role.title} — ${tpl.name}`}
                    srcDoc={html}
                    className="h-[540px] w-full"
                  />
                </div>
              </div>
            );
          })}
        </section>

        <section className="mt-14 grid gap-8 md:grid-cols-2">
          <div className="rounded-[16px] border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
            <h2 className="text-lg font-bold text-ink">
              {SEO_COPY.examples.whatWorksHeading}
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-ink">
              {role.whatWorks.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-[16px] border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
            <h2 className="text-lg font-bold text-ink">
              {SEO_COPY.examples.commonMistakesHeading}
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-ink">
              {role.commonMistakes.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent-600" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mt-14 space-y-4">
          <h2 className="text-xl font-bold text-ink">{SEO_COPY.examples.faqHeading}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {role.faqs.map((f) => (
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

        {/* Role Hub Links: 5 Template Variants + 3 Relevant Blog Posts */}
        <section className="mt-14 grid gap-8 md:grid-cols-2">
          <div className="rounded-[16px] border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
            <h2 className="text-lg font-bold text-ink">
              {role.title} Template Variants
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {PROGRAMMATIC_TEMPLATE_IDS.map((tid) => {
                const tpl = TEMPLATE_REGISTRY.find((t) => t.id === tid);
                if (!tpl) return null;
                return (
                  <li key={tid}>
                    <Link
                      href={`/examples/${role.slug}/${tid}`}
                      className="font-medium text-brand hover:underline"
                    >
                      {role.title} — {tpl.name} →
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="rounded-[16px] border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
            <h2 className="text-lg font-bold text-ink">
              Recommended {role.title} Guides
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {getAllBlogPosts()
                .slice(0, 3)
                .map((post) => (
                  <li key={post.slug}>
                    <Link
                      href={`/blog/${post.slug}`}
                      className="font-medium text-brand hover:underline"
                    >
                      {post.title} →
                    </Link>
                  </li>
                ))}
            </ul>
          </div>
        </section>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
        />
      </main>
      <Footer />
    </div>
  );
}
