import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { signOutAction } from "@/app/(auth)/sign-in/actions";
import { ONBOARDING_CONTENT, SIGN_IN_CONTENT } from "@/lib/app-content";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/Button";
import { inferRegionMode } from "@/lib/onboarding/defaults";
import { GuidedOnboarding } from "@/components/onboarding/GuidedOnboarding";
import type { RegionMode } from "@/lib/pipeline/schemas";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarded_at, display_name, headline, region_mode")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.onboarded_at) {
    redirect("/dashboard");
  }

  const hdrs = await headers();
  const country = hdrs.get("x-vercel-ip-country") ?? hdrs.get("cf-ipcountry");
  const acceptLang = hdrs.get("accept-language");
  const defaultRegion: RegionMode =
    (profile?.region_mode as RegionMode | null) ??
    inferRegionMode(country, acceptLang);

  return (
    <div className="flex min-h-screen flex-col bg-surface-alt px-6 py-8 md:px-10">
      <header className="mx-auto flex w-full max-w-[1100px] items-center justify-between">
        <span className="inline-flex items-center gap-1.5 font-[family-name:var(--font-display)] text-[20px] font-bold tracking-[-0.02em] text-ink">
          <span>{SIGN_IN_CONTENT.brandName}</span>
          <span
            aria-hidden="true"
            className="mt-1 inline-block h-2 w-2 rounded-full bg-accent"
          />
        </span>

        <form action={signOutAction}>
          <Button type="submit" variant="ghost" size="sm">
            <LogOut aria-hidden="true" className="h-4 w-4" />
            <span>{ONBOARDING_CONTENT.signOutLabel}</span>
          </Button>
        </form>
      </header>

      <main
        id="main-content"
        className="mx-auto w-full max-w-[1100px] flex-1 py-10 pb-20 lg:pb-10"
      >
        <GuidedOnboarding
          defaultRegion={defaultRegion}
          initialName={profile?.display_name ?? ""}
          initialRole={profile?.headline ?? ""}
        />
      </main>
    </div>
  );
}
