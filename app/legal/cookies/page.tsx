import type { Metadata } from "next";
import { Nav } from "@/components/sections/Nav";
import { Footer } from "@/components/sections/Footer";

export const metadata: Metadata = {
  title: "Cookie Policy | UdaanWerk",
  description: "Essential authentication cookies used by UdaanWerk.",
};

export default function CookiesLegalPage() {
  return (
    <div className="min-h-screen bg-surface text-ink">
      <Nav />
      <main id="main-content" className="mx-auto max-w-[820px] px-6 py-16 md:px-10">
        <h1 className="text-[32px] font-bold text-ink">Cookie Policy</h1>
        <div className="mt-6 space-y-4 text-sm leading-relaxed text-ink">
          <p>
            UdaanWerk uses only strictly necessary session cookies required for Supabase authentication. We do not use advertising trackers or third-party analytics cookies, so no cookie consent banner is required.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
