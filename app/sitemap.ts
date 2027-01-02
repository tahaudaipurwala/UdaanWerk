import type { MetadataRoute } from "next";
import { SITE_META } from "@/lib/content";
import { TEMPLATE_REGISTRY } from "@/lib/templates/registry";
import { EXAMPLE_ROLES } from "@/lib/examples/roles";
import { getAllBlogPosts } from "@/lib/blog/posts";
import { getAllTopicalGuides } from "@/lib/seo/guides";
import {
  buildProgrammaticPageContent,
  getProgrammaticCombinations,
} from "@/lib/seo/programmatic";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date("2026-12-12");

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: SITE_META.url, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_META.url}/pricing`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_META.url}/templates`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_META.url}/examples`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_META.url}/blog`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_META.url}/ats-score`, lastModified: now, changeFrequency: "weekly", priority: 0.95 },
  ];

  const templateRoutes: MetadataRoute.Sitemap = TEMPLATE_REGISTRY.map((t) => ({
    url: `${SITE_META.url}/templates/${t.id}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const exampleRoutes: MetadataRoute.Sitemap = EXAMPLE_ROLES.map((r) => ({
    url: `${SITE_META.url}/examples/${r.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.85,
  }));

  const blogRoutes: MetadataRoute.Sitemap = getAllBlogPosts().map((p) => ({
    url: `${SITE_META.url}/blog/${p.slug}`,
    lastModified: new Date(p.date),
    changeFrequency: "monthly",
    priority: 0.75,
  }));

  const guideRoutes: MetadataRoute.Sitemap = getAllTopicalGuides().map((g) => ({
    url: `${SITE_META.url}/guides/${g.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.9,
  }));

  const programmaticRoutes: MetadataRoute.Sitemap = getProgrammaticCombinations()
    .filter(({ role, template }) => buildProgrammaticPageContent(role, template).passesQualityGate)
    .map(({ role, template }) => ({
      url: `${SITE_META.url}/examples/${role.slug}/${template.id}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    }));

  return [
    ...staticRoutes,
    ...templateRoutes,
    ...exampleRoutes,
    ...programmaticRoutes,
    ...guideRoutes,
    ...blogRoutes,
  ];
}
