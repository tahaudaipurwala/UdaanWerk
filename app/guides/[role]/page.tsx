import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Nav } from "@/components/sections/Nav";
import { Footer } from "@/components/sections/Footer";
import { Button } from "@/components/ui/Button";
import { getAllTopicalGuides, getTopicalGuideBySlug } from "@/lib/seo/guides";
import { PROGRAMMATIC_TEMPLATE_IDS } from "@/lib/seo/programmatic";
import { getAllBlogPosts } from "@/lib/blog/posts";
import { SITE_META } from "@/lib/content";

export function generateStaticParams() {
  return getAllTopicalGuides().map((g) => ({ role: g.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ role: string }>;
}): Promise<Metadata> {
  const { role: slug } = await params;
  const guide = getTopicalGuideBySlug(slug);
  if (!guide) return {};
  return {
    title: `${guide.title} | UdaanWerk`,
    description: guide.description,
    alternates: { canonical: `/guides/${guide.slug}` },
  };
}

export default async function TopicalGuidePage({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { role: slug } = await params;
  const guide = getTopicalGuideBySlug(slug);
  if (!guide) notFound();

  const posts = getAllBlogPosts().filter((p) =>
    guide.supportingBlogSlugs.includes(p.slug)
  );

  const articleLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.description,
    author: { "@type": "Organization", name: SITE_META.name },
    publisher: { "@type": "Organization", name: SITE_META.name },
    mainEntityOfPage: `${SITE_META.url}/guides/${guide.slug}`,
  };

  return (
    <div className="min-h-screen bg-surface text-ink">
      <Nav />
      <main id="main-content" className="mx-auto max-w-[920px] px-6 py-12 md:px-10 md:py-20">
        <header className="space-y-4">
          <p className="inline-flex items-center rounded-full border border-border bg-surface-alt px-3 py-1 text-xs font-semibold text-brand">
            Definitive Guide · {guide.wordCount.toLocaleString()} words
          </p>
          <h1 className="text-[32px] font-bold leading-[1.1] tracking-[-0.02em] text-ink md:text-[44px]">
            {guide.title}
          </h1>
          <p className="text-base leading-relaxed text-muted">{guide.description}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button href={`/examples/${guide.roleSlug}`} variant="primary" size="md">
              View {guide.roleTitle} Examples
            </Button>
            <Button href="/ats-score" variant="outline" size="md">
              Run Free ATS Score
            </Button>
            <Button href="/templates" variant="outline" size="md">
              Browse Templates
            </Button>
          </div>
        </header>

        <article className="mt-12 space-y-10">
          {guide.sections.map((sec) => (
            <section key={sec.heading} className="space-y-4">
              <h2 className="text-2xl font-bold text-ink">{sec.heading}</h2>
              {sec.paragraphs.map((p, idx) => (
                <p key={idx} className="text-base leading-relaxed text-muted">
                  {p}
                </p>
              ))}
            </section>
          ))}
        </article>

        <section className="mt-14 grid gap-6 rounded-[16px] border border-border bg-surface-alt/50 p-6 md:grid-cols-2">
          <div>
            <h2 className="text-lg font-bold text-ink">
              {guide.roleTitle} Template Examples
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {PROGRAMMATIC_TEMPLATE_IDS.map((tid) => (
                <li key={tid}>
                  <Link
                    href={`/examples/${guide.roleSlug}/${tid}`}
                    className="font-medium text-brand hover:underline"
                  >
                    {guide.roleTitle} ({tid}) →
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-lg font-bold text-ink">Supporting Deep Dives</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {posts.map((post) => (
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
      </main>
      <Footer />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }}
      />
    </div>
  );
}
