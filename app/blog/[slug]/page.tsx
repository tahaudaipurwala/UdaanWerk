import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Nav } from "@/components/sections/Nav";
import { Footer } from "@/components/sections/Footer";
import { Button } from "@/components/ui/Button";
import { getAllBlogPosts, getBlogPostBySlug } from "@/lib/blog/posts";
import { SEO_COPY } from "@/lib/copy/seo";
import { SITE_META } from "@/lib/content";

export function generateStaticParams() {
  return getAllBlogPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) return {};
  return {
    title: `${post.title} | UdaanWerk Career Hub`,
    description: post.description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title: post.title,
      description: post.description,
      type: "article",
      publishedTime: post.date,
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) notFound();

  const articleLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    author: { "@type": "Organization", name: post.author },
    publisher: { "@type": "Organization", name: SITE_META.name },
    mainEntityOfPage: `${SITE_META.url}/blog/${post.slug}`,
  };

  return (
    <div className="min-h-screen bg-surface text-ink">
      <Nav />
      <main id="main-content" className="mx-auto max-w-[780px] px-6 py-12 md:px-10 md:py-20">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {SEO_COPY.blog.backToHub}
        </Link>

        <article className="mt-6">
          <header>
            <p className="text-xs font-medium text-muted">
              {post.date} · {post.author}
            </p>
            <h1 className="mt-3 text-[32px] font-bold leading-[1.12] tracking-[-0.02em] text-ink md:text-[42px]">
              {post.title}
            </h1>
            <p className="mt-4 text-lg text-muted">{post.description}</p>
          </header>

          <div className="mt-10 space-y-6 text-base leading-relaxed text-ink">
            {post.blocks.map((block, idx) => {
              if (block.type === "h2") {
                return (
                  <h2 key={idx} className="pt-4 text-2xl font-bold tracking-[-0.015em] text-ink">
                    {block.text}
                  </h2>
                );
              }
              if (block.type === "ul") {
                return (
                  <ul key={idx} className="list-disc space-y-2 pl-6 text-ink">
                    {block.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                );
              }
              return <p key={idx}>{block.text}</p>;
            })}
          </div>

          <div className="mt-12 flex flex-wrap gap-3 rounded-[16px] border border-border bg-surface-alt/70 p-6">
            <Button href="/generate" variant="primary" size="md">
              {SEO_COPY.blog.tryGeneratorCta}
            </Button>
            <Button href={`/examples/${post.exampleRole}`} variant="outline" size="md">
              {SEO_COPY.blog.seeExampleCta(post.exampleRoleTitle)}
            </Button>
          </div>
        </article>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }}
        />
      </main>
      <Footer />
    </div>
  );
}
