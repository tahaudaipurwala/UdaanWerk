import { createClient } from "@/lib/supabase/server";
import { WatchlistView } from "@/components/watchlist/WatchlistView";
import { MILESTONE9_COPY } from "@/lib/copy/milestone9";
import { WATCHLIST_LIMITS } from "@/lib/platform/watchlist";

export const dynamic = "force-dynamic";

export default async function WatchlistPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: companies } = await supabase
    .from("watchlist")
    .select("id, company_name, careers_url, last_checked_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const ids = (companies ?? []).map((c) => c.id);
  const { data: events } = ids.length
    ? await supabase
        .from("watchlist_events")
        .select("id, kind, source_url, summary, occurred_on")
        .in("watchlist_id", ids)
        .order("occurred_on", { ascending: false })
        .limit(30)
    : { data: [] };

  return (
    <section aria-labelledby="watchlist-heading" className="space-y-6">
      <div>
        <h1
          id="watchlist-heading"
          className="text-[28px] leading-[1.15] font-bold tracking-[-0.02em] text-ink md:text-[32px]"
        >
          {MILESTONE9_COPY.watchlist.heading}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {MILESTONE9_COPY.watchlist.subheading}{" "}
          {MILESTONE9_COPY.watchlist.capNotice(WATCHLIST_LIMITS.free)}
        </p>
      </div>

      <WatchlistView companies={companies ?? []} events={events ?? []} />
    </section>
  );
}
