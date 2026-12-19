import type { Metadata } from "next";
import { Nav } from "@/components/sections/Nav";
import { Footer } from "@/components/sections/Footer";
import dpdpTables from "@/lib/compliance/dpdp-tables.json";

export const metadata: Metadata = {
  title: "Privacy Policy | UdaanWerk",
  description: "How UdaanWerk handles personal data under GDPR, India DPDP, and CCPA.",
};

export default function PrivacyLegalPage() {
  return (
    <div className="min-h-screen bg-surface text-ink">
      <Nav />
      <main id="main-content" className="mx-auto max-w-[820px] px-6 py-16 md:px-10">
        <h1 className="text-[32px] font-bold text-ink">Privacy Policy</h1>
        <p className="mt-3 text-sm text-muted">
          Effective December 2026 · Contact: privacy@udaanwerk.com · Support: support@udaanwerk.com (48h SLA)
        </p>
        <div className="mt-8 space-y-6 text-sm leading-relaxed text-ink">
          <p>
            UdaanWerk processes only the career evidence you explicitly import or author. We never sell personal data, never train models on your resumes, and isolate all user tables with Row Level Security.
          </p>
          <p>
            <strong>AI Disclosure:</strong> UdaanWerk uses AI to draft content; every factual claim is verified by the candidate.
          </p>
          <h2 className="text-lg font-bold text-ink">Data We Process (GDPR &amp; India DPDP)</h2>
          <div className="overflow-x-auto rounded-[12px] border border-border">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-surface-alt uppercase text-muted">
                <tr>
                  <th className="px-4 py-2.5">Table</th>
                  <th className="px-4 py-2.5">Purpose</th>
                  <th className="px-4 py-2.5">Retention</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {dpdpTables.map((row) => (
                  <tr key={row.table}>
                    <td className="px-4 py-2 font-mono">{row.table}</td>
                    <td className="px-4 py-2">{row.purpose}</td>
                    <td className="px-4 py-2 text-muted">{row.retention}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
