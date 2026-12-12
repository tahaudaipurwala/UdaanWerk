import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/sections/Nav";
import { Footer } from "@/components/sections/Footer";
import { getAllBlogPosts } from "@/lib/blog/posts";
import { SEO_COPY } from "@/lib/copy/seo";

export const metadata: Metadata = {
  title: SEO_COPY.blog.title,
  description: SEO_COPY.blog.description,
  alternates: { canonical: "/blog" },
};

export default function BlogIndexPage() {
  const posts = getAllBlogPosts();

  return (
    <div className="min-h-screen bg-surface text-ink">
      <Nav />
      <main id="main-content" className="mx-auto max-w-[1200px] px-6 py-16 md:px-10 md:py-24">
        <header className="max-w-[700px]">
          <h1 className="text-[36px] font-bold leading-[1.1] tracking-[-0.02em] text-ink md:text-[48px]">
            {SEO_COPY.blog.heading}
          </h1>
          <p className="mt-4 text-lg text-muted">{SEO_COPY.blog.subheading}</p>
        </header>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <article
              key={post.slug}
              className="flex flex-col justify-between rounded-[16px] border border-border bg-surface p-6 shadow-[var(--shadow-card)]"
            >
              <div>
                <p className="text-xs font-medium text-muted">
                  {post.date} · {post.author}
                </p>
                <h2 className="mt-3 text-lg font-bold leading-snug text-ink">
                  <Link href={`/blog/${post.slug}`} className="hover:underline">
                    {post.title}
                  </Link>
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {post.description}
                </p>
              </div>
              <Link
                href={`/blog/${post.slug}`}
                className="mt-6 inline-flex text-sm font-semibold text-brand hover:underline"
              >
                {SEO_COPY.blog.readMore}
              </Link>
            </article>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
