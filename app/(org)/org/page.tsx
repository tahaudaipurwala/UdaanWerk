import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/Button";
import { MILESTONE9_COPY } from "@/lib/copy/milestone9";
import { createOrganization, postReviewComment } from "./actions";

export const dynamic = "force-dynamic";

export default async function OrgRosterPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: memberships } = await supabase
    .from("org_members")
    .select("org_id, role")
    .eq("user_id", user.id)
    .limit(1);

  const membership = memberships?.[0];
  const { data: org } = membership
    ? await supabase
        .from("organizations")
        .select("id, name, seat_limit")
        .eq("id", membership.org_id)
        .maybeSingle()
    : { data: null };

  if (!org) {
    return (
      <section className="space-y-6">
        <h1 className="text-[26px] font-bold text-ink">{MILESTONE9_COPY.org.createOrgHeading}</h1>
        <form
          action={async (fd) => {
            "use server";
            await createOrganization(fd);
          }}
          className="flex max-w-[460px] gap-3"
        >
          <input
            name="name"
            type="text"
            required
            placeholder={MILESTONE9_COPY.org.orgNamePlaceholder}
            className="h-10 flex-1 rounded-[12px] border border-border bg-surface px-3.5 text-sm text-ink"
          />
          <Button type="submit" variant="primary" size="sm">
            {MILESTONE9_COPY.org.createOrgButton}
          </Button>
        </form>
      </section>
    );
  }

  const { data: members } = await supabase
    .from("org_members")
    .select("id, user_id, display_name, role, target_role_family")
    .eq("org_id", org.id)
    .order("created_at", { ascending: false });

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-[28px] font-bold tracking-[-0.02em] text-ink">
          {org.name} — {MILESTONE9_COPY.org.rosterHeading}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {MILESTONE9_COPY.org.rosterSubheading} ({(members ?? []).length}/{org.seat_limit} seats)
        </p>
      </div>

      <div className="space-y-4">
        {(members ?? []).map((m) => (
          <div
            key={m.id}
            className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-base font-bold text-ink">{m.display_name}</p>
                <p className="text-xs text-muted">
                  {m.role} · {m.target_role_family ?? "No target role"}
                </p>
              </div>
              <span className="rounded-full border border-border bg-surface-alt px-3 py-1 text-xs font-medium text-muted">
                {MILESTONE9_COPY.org.exportBlockedLabel}
              </span>
            </div>

            {m.user_id && (
              <form action={postReviewComment} className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
                <input type="hidden" name="orgId" value={org.id} />
                <input type="hidden" name="memberUserId" value={m.user_id} />
                <input
                  type="text"
                  name="generationId"
                  required
                  placeholder="Generation UUID"
                  className="h-9 rounded-[10px] border border-border bg-surface px-3 text-xs text-ink"
                />
                <input
                  type="text"
                  name="comment"
                  required
                  placeholder={MILESTONE9_COPY.org.commentPlaceholder}
                  className="h-9 flex-1 rounded-[10px] border border-border bg-surface px-3 text-xs text-ink"
                />
                <Button type="submit" variant="outline" size="sm">
                  {MILESTONE9_COPY.org.submitCommentButton}
                </Button>
              </form>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
