import { createAdminClient } from "@/lib/supabase/admin";
import { SUPPORT_CATEGORIES } from "@/lib/admin/measurement";
import { Button } from "@/components/ui/Button";
import { createSupportThreadAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminSupportPage() {
  const admin = createAdminClient();
  const { data: threads } = await admin
    .from("support_threads")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-[26px] font-bold tracking-[-0.02em] text-ink">
          Support Inbox (Manual Entry)
        </h1>
        <p className="mt-1 text-sm text-muted">
          Log inbound support threads and categorize them.
        </p>
      </div>

      <form
        action={createSupportThreadAction}
        className="grid gap-3 rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] sm:grid-cols-2"
      >
        <input
          name="subject"
          type="text"
          required
          placeholder="Subject"
          className="h-10 rounded-[12px] border border-border bg-surface px-3 text-sm text-ink"
        />
        <select
          name="category"
          defaultValue="other"
          className="h-10 rounded-[12px] border border-border bg-surface px-3 text-sm text-ink"
        >
          {SUPPORT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <textarea
          name="body"
          rows={3}
          required
          placeholder="Message body…"
          className="sm:col-span-2 rounded-[12px] border border-border bg-surface p-3 text-sm text-ink"
        />
        <div>
          <Button type="submit" variant="primary" size="sm">
            Log support thread
          </Button>
        </div>
      </form>

      <div className="space-y-3">
        {(threads ?? []).map((t) => (
          <div
            key={t.id}
            className="flex items-center justify-between rounded-[12px] border border-border bg-surface p-4 shadow-[var(--shadow-card)]"
          >
            <div>
              <p className="text-sm font-bold text-ink">{t.subject}</p>
              <p className="text-xs text-muted">
                {t.category} · {t.status}
              </p>
            </div>
            <span className="text-xs text-muted">
              {new Date(t.created_at).toLocaleDateString()}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
