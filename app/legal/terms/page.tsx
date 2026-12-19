import type { Metadata } from "next";
import { Nav } from "@/components/sections/Nav";
import { Footer } from "@/components/sections/Footer";

export const metadata: Metadata = {
  title: "Terms of Service | UdaanWerk",
  description: "Terms of service for using UdaanWerk.",
};

export default function TermsLegalPage() {
  return (
    <div className="min-h-screen bg-surface text-ink">
      <Nav />
      <main id="main-content" className="mx-auto max-w-[820px] px-6 py-16 md:px-10">
        <h1 className="text-[32px] font-bold text-ink">Terms of Service</h1>
        <p className="mt-3 text-sm text-muted">Effective December 2026 · Contact: support@udaanwerk.com</p>
        <div className="mt-8 space-y-4 text-sm leading-relaxed text-ink">
          <p>You retain full ownership of all resumes, GitHub imports, credentials, and outputs generated with UdaanWerk.</p>
          <p>UdaanWerk uses AI to draft content; every factual claim is verified by the candidate.</p>
          <p>Paid Pro ($12/mo USD) and Team ($8/seat/mo USD, min 3 seats) subscriptions include a 7-day grace period on failed renewals before downgrading to Free.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
