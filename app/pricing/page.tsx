import type { Metadata } from "next";
import { Nav } from "@/components/sections/Nav";
import { Footer } from "@/components/sections/Footer";
import { PricingSection } from "@/components/pricing/PricingSection";
import { MILESTONE13_COPY } from "@/lib/copy/milestone13";

export const metadata: Metadata = {
  title: MILESTONE13_COPY.pricing.title,
  description: MILESTONE13_COPY.pricing.description,
  alternates: { canonical: "/pricing" },
};

export default function PricingPage() {
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: MILESTONE13_COPY.pricing.faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };

  return (
    <div className="min-h-screen bg-surface text-ink">
      <Nav />
      <main id="main-content" className="mx-auto max-w-[1200px] px-6 py-16 md:px-10 md:py-24">
        <header className="max-w-[700px]">
          <h1 className="text-[36px] font-bold leading-[1.1] tracking-[-0.02em] text-ink md:text-[48px]">
            {MILESTONE13_COPY.pricing.heading}
          </h1>
          <p className="mt-4 text-lg text-muted">
            {MILESTONE13_COPY.pricing.subheading}
          </p>
        </header>

        <div className="mt-10">
          <PricingSection />
        </div>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
        />
      </main>
      <Footer />
    </div>
  );
}
