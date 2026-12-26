"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { MILESTONE13_COPY } from "@/lib/copy/milestone13";
import { cancelSubscriptionAction } from "@/app/(app)/settings/billing/actions";

export function CancelSubscriptionButton({ isCanceled }: { isCanceled: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const [canceled, setCanceled] = useState(isCanceled);
  const [isPending, startTransition] = useTransition();
  const copy = MILESTONE13_COPY.billing;

  if (canceled) {
    return <p className="text-xs font-medium text-muted">{copy.canceledNotice}</p>;
  }

  if (!confirming) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setConfirming(true)}
      >
        {copy.cancelStep1}
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const res = await cancelSubscriptionAction();
          if (res.success) setCanceled(true);
        })
      }
    >
      {copy.cancelStep2}
    </Button>
  );
}
