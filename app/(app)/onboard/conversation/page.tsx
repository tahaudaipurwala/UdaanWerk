import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { assembleMasterProfile } from "@/lib/assembler";
import { ConversationBuilder } from "@/components/profile/ConversationBuilder";
import { MILESTONE8_COPY } from "@/lib/copy/milestone8";

export const dynamic = "force-dynamic";

export default async function ConversationOnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const [masterProfile, recentConvRes] = await Promise.all([
    assembleMasterProfile(user.id),
    supabase
      .from("sources")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .like("label", "Conversation · %")
      .gte("created_at", dayAgo),
  ]);

  const dailyLimitReached = (recentConvRes.count ?? 0) >= 3;

  return (
    <section aria-labelledby="conv-heading" className="space-y-6">
      <Link
        href="/profile"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {MILESTONE8_COPY.conversation.backLabel}
      </Link>

      <div>
        <h1
          id="conv-heading"
          className="text-[26px] font-bold tracking-[-0.02em] text-ink"
        >
          {MILESTONE8_COPY.conversation.heading}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {MILESTONE8_COPY.conversation.subheading}
        </p>
      </div>

      <ConversationBuilder
        masterProfile={masterProfile}
        dailyLimitReached={dailyLimitReached}
      />
    </section>
  );
}
