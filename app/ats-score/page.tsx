import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/sections/Nav";
import { Footer } from "@/components/sections/Footer";
import { FreeAtsHook } from "@/components/sections/FreeAtsHook";
import { Button } from "@/components/ui/Button";
import { SITE_META } from "@/lib/content";

export const metadata: Metadata = {
  title: "Free ATS Score Checker — Instant Resume Parse Test | UdaanWerk",
  description:
    "Check your free ATS score in seconds. Upload your resume PDF and paste a job description for a deterministic parse test and missing-keyword report—no account required.",
  alternates: { canonical: "/ats-score" },
  openGraph: {
    title: "Free ATS Score Checker — Instant Resume Parse Test | UdaanWerk",
    description:
      "Get an instant free ATS score and see what applicant tracking systems extract from your PDF.",
    url: `${SITE_META.url}/ats-score`,
  },
};

const ATS_FAQS = [
  {
    question: "How does the free ATS score checker work?",
    answer:
      "It runs our deterministic Auditor over your uploaded PDF and pasted job description—checking section detection, keyword coverage, formatting, and readability with zero LLM calls.",
  },
  {
    question: "Do I need an account to get my free ATS score?",
    answer:
      "No. You can upload your PDF and view your parse test and score immediately without signing up.",
  },
  {
    question: "How do I fix missing keywords or formatting warnings?",
    answer:
      "Click 'Fix these issues with UdaanWerk' to create a free account, import your GitHub or LinkedIn proof of work, and generate a tailored, provenance-verified resume.",
  },
];

export default function FreeAtsScorePage() {
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: ATS_FAQS.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };

  const appLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "UdaanWerk Free ATS Score Checker",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Any",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    url: `${SITE_META.url}/ats-score`,
  };

  return (
    <div className="min-h-screen bg-surface text-ink">
      <Nav />
      <main id="main-content" className="mx-auto max-w-[1200px] px-6 py-12 md:px-10 md:py-20">
        <header className="max-w-[760px]">
          <p className="inline-flex items-center rounded-full border border-border bg-surface-alt px-3 py-1 text-xs font-semibold text-brand">
            Free ATS Score · Deterministic Parse Test · No Account Required
          </p>
          <h1 className="mt-4 text-[36px] font-bold leading-[1.08] tracking-[-0.02em] text-ink md:text-[52px]">
            Check your free ATS score before you apply.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted md:text-lg">
            Upload your resume PDF and paste a target job description. See exactly what an applicant tracking parser extracts, which keywords are missing, and how your layout scores.
          </p>
        </header>

        <div className="mt-8">
          <FreeAtsHook />
        </div>

        <section className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-border bg-ink p-6 text-white">
          <div>
            <h2 className="text-xl font-bold">Ready to fix every warning?</h2>
            <p className="mt-1 text-sm text-white/80">
              Turn your GitHub repos, credentials, and work history into a verified resume tailored to this job.
            </p>
          </div>
          <Button href="/sign-in" variant="primary" size="lg">
            Fix these issues with UdaanWerk → sign up
          </Button>
        </section>

        <section className="mt-14 max-w-[820px] space-y-4">
          <h2 className="text-2xl font-bold text-ink">Free ATS Score FAQ</h2>
          <div className="space-y-3">
            {ATS_FAQS.map((f) => (
              <div key={f.question} className="rounded-[12px] border border-border bg-surface-alt/50 p-4">
                <h3 className="text-sm font-bold text-ink">{f.question}</h3>
                <p className="mt-1 text-sm text-muted">{f.answer}</p>
              </div>
            ))}
          </div>
          <p className="pt-2 text-sm text-muted">
            Want to see what high-scoring resumes look like? Browse{" "}
            <Link href="/examples" className="font-semibold text-brand hover:underline">
              role-specific resume examples
            </Link>{" "}
            or{" "}
            <Link href="/templates" className="font-semibold text-brand hover:underline">
              ATS-first templates
            </Link>
            .
          </p>
        </section>
      </main>
      <Footer />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(appLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />
    </div>
  );
}
