import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, Upload, Users, ArrowLeftRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { MILESTONE9_COPY } from "@/lib/copy/milestone9";

export const dynamic = "force-dynamic";

export default async function OrgLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  return (
    <div className="min-h-screen bg-surface-alt/40 text-ink lg:flex">
      <aside
        aria-label="Organization navigation"
        className="w-full border-b border-border bg-surface p-5 lg:w-[240px] lg:shrink-0 lg:border-r lg:border-b-0"
      >
        <div className="flex items-center gap-2 font-bold text-ink">
          <Building2 aria-hidden="true" className="h-5 w-5 text-brand" />
          <span>{MILESTONE9_COPY.org.brandLabel}</span>
        </div>

        <nav className="mt-6 space-y-1.5 text-sm">
          <Link
            href="/org"
            className="flex items-center gap-2.5 rounded-[12px] px-3 py-2 font-medium text-ink hover:bg-surface-alt"
          >
            <Users aria-hidden="true" className="h-4 w-4 text-brand" />
            {MILESTONE9_COPY.org.navRoster}
          </Link>
          <Link
            href="/org/import"
            className="flex items-center gap-2.5 rounded-[12px] px-3 py-2 font-medium text-ink hover:bg-surface-alt"
          >
            <Upload aria-hidden="true" className="h-4 w-4 text-brand" />
            {MILESTONE9_COPY.org.navImport}
          </Link>
        </nav>

        <div className="mt-8 border-t border-border pt-4">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-xs font-semibold text-brand hover:underline"
          >
            <ArrowLeftRight aria-hidden="true" className="h-3.5 w-3.5" />
            {MILESTONE9_COPY.org.switchToPersonal}
          </Link>
        </div>
      </aside>

      <main id="main-content" className="flex-1 p-6 md:p-10">
        <div className="mx-auto max-w-[1100px]">{children}</div>
      </main>
    </div>
  );
}
