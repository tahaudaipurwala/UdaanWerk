"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { MessageSquarePlus, X } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function FeedbackWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    const res = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        route: pathname,
        lastAction: "in-app-widget",
        message,
      }),
    });
    if (res.ok) {
      setSent(true);
      setMessage("");
      setTimeout(() => {
        setSent(false);
        setOpen(false);
      }, 1200);
    }
  };

  return (
    <div className="fixed right-5 bottom-5 z-50">
      {!open ? (
        <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
          <MessageSquarePlus aria-hidden="true" className="h-4 w-4" />
          Feedback
        </Button>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="w-[300px] rounded-[16px] border border-border bg-surface p-4 shadow-[var(--shadow-card)] space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-ink">Send Feedback</span>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close feedback">
              <X className="h-4 w-4 text-muted" />
            </button>
          </div>
          <textarea
            rows={3}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share a bug or idea…"
            className="w-full rounded-[10px] border border-border bg-surface p-2.5 text-xs text-ink"
          />
          {sent ? (
            <p className="text-xs font-semibold text-emerald-700">Thanks — feedback saved.</p>
          ) : (
            <Button type="submit" variant="primary" size="sm" className="w-full">
              Submit
            </Button>
          )}
        </form>
      )}
    </div>
  );
}
