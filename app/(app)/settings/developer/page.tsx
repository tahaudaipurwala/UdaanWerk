import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { DeveloperTokensView } from "@/components/settings/DeveloperTokensView";
import { MILESTONE9_COPY } from "@/lib/copy/milestone9";

export const dynamic = "force-dynamic";

export default async function DeveloperSettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [tokensRes, hooksRes] = await Promise.all([
    supabase
      .from("api_tokens")
      .select("id, name, token_prefix, revoked_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("webhook_endpoints")
      .select("id, url, active")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  return (
    <section className="space-y-6">
      <Link href="/settings" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Settings
      </Link>
      <div>
        <h1 className="text-[26px] font-bold tracking-[-0.02em] text-ink">
          {MILESTONE9_COPY.developer.heading}
        </h1>
        <p className="mt-1 text-sm text-muted">{MILESTONE9_COPY.developer.subheading}</p>
      </div>
      <DeveloperTokensView tokens={tokensRes.data ?? []} webhooks={hooksRes.data ?? []} />
    </section>
  );
}
