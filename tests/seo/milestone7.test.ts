import { describe, expect, it } from "vitest";
import { assertNoDemoUserCollision, SYNTHETIC_PERSONAS } from "@/fixtures/personas";
import { TEMPLATE_REGISTRY } from "@/lib/templates/registry";
import { EXAMPLE_ROLES, getExampleRoleBySlug } from "@/lib/examples/roles";
import { getAllBlogPosts } from "@/lib/blog/posts";
import sitemap from "@/app/sitemap";
import { POST as freeAtsScorePost } from "@/app/api/free-ats-score/route";
import { renderResumePdf } from "@/lib/pipeline/renderer";
import { runGenerationPipeline } from "@/lib/pipeline/runner";

describe("Milestone 7 Acquisition & SEO Surface", () => {
  it("verifies synthetic fixtures never collide with demo/real users", () => {
    expect(() => assertNoDemoUserCollision()).not.toThrow();
    expect(Object.keys(SYNTHETIC_PERSONAS).length).toBeGreaterThanOrEqual(4);
  });

  it("ships 8 templates, 20 role examples, and 6 blog posts linking to valid examples", () => {
    expect(TEMPLATE_REGISTRY).toHaveLength(8);
    expect(EXAMPLE_ROLES).toHaveLength(20);

    const posts = getAllBlogPosts();
    expect(posts.length).toBeGreaterThanOrEqual(6);
    for (const post of posts) {
      expect(getExampleRoleBySlug(post.exampleRole)).toBeDefined();
    }
  });

  it("generates sitemap covering /, /templates, /examples, /blog and excluding /r/*", () => {
    const entries = sitemap();
    const urls = entries.map((e) => e.url);

    expect(urls.some((u) => u.endsWith("/templates"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/examples"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/blog"))).toBe(true);
    expect(urls.some((u) => u.includes("/templates/plain-ats"))).toBe(true);
    expect(urls.some((u) => u.includes("/examples/backend-engineer"))).toBe(true);
    expect(urls.some((u) => u.includes("/r/"))).toBe(false);
    expect(entries.length).toBeGreaterThanOrEqual(1 + 3 + 8 + 20 + 6);
  });

  it("/api/free-ats-score scores a PDF in < 3s with zero LLM calls", async () => {
    const persona = SYNTHETIC_PERSONAS.backend!;
    const gen = await runGenerationPipeline({
      jdText: "Senior Backend Engineer\nBuild Go, Redis, Postgres, and Kubernetes services.",
      locale: "en-US",
      regionMode: "us_uk",
      templateId: "plain-ats",
      tier: "free",
      masterProfile: persona.resume,
      inventory: persona.inventory,
    });
    const pdfBuf = await renderResumePdf(gen.draft, "plain-ats", "us_uk");

    const formData = new FormData();
    formData.append(
      "file",
      new File([new Uint8Array(pdfBuf)], "resume.pdf", { type: "application/pdf" })
    );
    formData.append(
      "jdText",
      "Senior Backend Engineer\nGo, Redis, Postgres, Kubernetes, OpenTelemetry."
    );

    const req = new Request("http://localhost:3000/api/free-ats-score", {
      method: "POST",
      body: formData,
    });

    const start = Date.now();
    const res = await freeAtsScorePost(req);
    const elapsed = Date.now() - start;

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      atsScore: number;
      tokenUsage: { llmCalls: number };
    };
    expect(body.atsScore).toBeGreaterThan(0);
    expect(body.tokenUsage.llmCalls).toBe(0);
    expect(elapsed).toBeLessThan(3000);
  }, 15_000);
});
