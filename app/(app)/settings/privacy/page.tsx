import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PrivacyLocalView } from "@/components/settings/PrivacyLocalView";
import { MILESTONE9_COPY } from "@/lib/copy/milestone9";

export const dynamic = "force-dynamic";

export default function PrivacySettingsPage() {
  return (
    <section className="space-y-6">
      <Link href="/settings" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Settings
      </Link>
      <div>
        <h1 className="text-[26px] font-bold tracking-[-0.02em] text-ink">
          {MILESTONE9_COPY.privacy.heading}
        </h1>
        <p className="mt-1 text-sm text-muted">{MILESTONE9_COPY.privacy.subheading}</p>
      </div>
      <PrivacyLocalView />
    </section>
  );
}
