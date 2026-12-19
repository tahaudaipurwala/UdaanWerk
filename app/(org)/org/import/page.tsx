import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BulkImportView } from "@/components/org/BulkImportView";
import { MILESTONE9_COPY } from "@/lib/copy/milestone9";

export const dynamic = "force-dynamic";

export default async function OrgImportPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const { data: membership } = await supabase
    .from("org_members")
    .select("org_id")
    .eq("user_id", user.id)
    .in("role", ["owner", "coach"])
    .limit(1)
    .maybeSingle();

  if (!membership) redirect("/org");

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-[26px] font-bold tracking-[-0.02em] text-ink">
          {MILESTONE9_COPY.bulkImport.heading}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {MILESTONE9_COPY.bulkImport.subheading}
        </p>
      </div>

      <BulkImportView orgId={membership.org_id} />
    </section>
  );
}
