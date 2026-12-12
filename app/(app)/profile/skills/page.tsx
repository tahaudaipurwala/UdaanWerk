import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { assembleMasterProfile } from "@/lib/assembler";
import { SkillGraphView } from "@/components/profile/SkillGraphView";
import { MILESTONE8_COPY } from "@/lib/copy/milestone8";

export const dynamic = "force-dynamic";

export default async function ProfileSkillsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [masterProfile, sourcesRes, credsRes, achsRes] = await Promise.all([
    assembleMasterProfile(user.id),
    supabase.from("sources").select("id, kind").eq("user_id", user.id),
    supabase.from("credentials").select("id").eq("user_id", user.id),
    supabase.from("achievements").select("id").eq("user_id", user.id),
  ]);

  const sources = sourcesRes.data ?? [];
  const inventory = {
    sourceIdsByKind: {
      github: sources.find((s) => s.kind === "github")?.id,
      linkedin_pdf: sources.find((s) => s.kind === "linkedin_pdf")?.id,
    },
    credentialIds: (credsRes.data ?? []).map((c) => c.id),
    achievementIds: (achsRes.data ?? []).map((a) => a.id),
  };

  return (
    <section aria-labelledby="skills-heading" className="space-y-6">
      <Link
        href="/profile"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {MILESTONE8_COPY.skills.backLabel}
      </Link>

      <div>
        <h1
          id="skills-heading"
          className="text-[26px] font-bold tracking-[-0.02em] text-ink"
        >
          {MILESTONE8_COPY.skills.heading}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {MILESTONE8_COPY.skills.subheading}
        </p>
      </div>

      <SkillGraphView masterProfile={masterProfile} inventory={inventory} />
    </section>
  );
}
