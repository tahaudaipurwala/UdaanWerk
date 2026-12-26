export interface ReferralRecord {
  id: string;
  referrer_user_id: string;
  referred_user_id: string;
  activated_at: string | null;
  reward_granted: boolean;
}

/**
 * Pure transition helper for referral activation rewards.
 * Grants 1 free month of Pro to both referrer and referred user once.
 */
export function processReferralActivation(
  referral: ReferralRecord,
  now = new Date()
): {
  shouldGrant: boolean;
  updatedReferral: ReferralRecord;
  rewardMonthsEach: number;
} {
  if (referral.reward_granted) {
    return {
      shouldGrant: false,
      updatedReferral: referral,
      rewardMonthsEach: 0,
    };
  }

  return {
    shouldGrant: true,
    updatedReferral: {
      ...referral,
      activated_at: referral.activated_at ?? now.toISOString(),
      reward_granted: true,
    },
    rewardMonthsEach: 1,
  };
}

export function aggregateObjections(
  rows: Array<{ moment: string; reason: string }>
): {
  byReason: Array<{ reason: string; count: number }>;
  byMoment: Array<{ moment: string; count: number }>;
} {
  const reasonMap = new Map<string, number>();
  const momentMap = new Map<string, number>();

  for (const r of rows) {
    reasonMap.set(r.reason, (reasonMap.get(r.reason) ?? 0) + 1);
    momentMap.set(r.moment, (momentMap.get(r.moment) ?? 0) + 1);
  }

  return {
    byReason: Array.from(reasonMap.entries())
      .map(([reason, count]) => ({ reason, count }))
      .sort((a, b) => b.count - a.count),
    byMoment: Array.from(momentMap.entries())
      .map(([moment, count]) => ({ moment, count }))
      .sort((a, b) => b.count - a.count),
  };
}
