export type PlanId = "free" | "pro" | "team";

export interface PlanDefinition {
  id: PlanId;
  name: string;
  priceMonthlyUsd: number;
  minSeats: number;
  generations_per_month: number;
  resume_links: number;
  watchlist_companies: number;
  custom_domain: boolean;
  accessible_pdf: boolean;
  multilingual_export: boolean;
  org_mode: boolean;
}

/**
 * Single source of truth for all plan limits and pricing (USD only).
 */
export const PLANS: Record<PlanId, PlanDefinition> = {
  free: {
    id: "free",
    name: "Free",
    priceMonthlyUsd: 0,
    minSeats: 1,
    generations_per_month: 3,
    resume_links: 1,
    watchlist_companies: 10,
    custom_domain: false,
    accessible_pdf: false,
    multilingual_export: false,
    org_mode: false,
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceMonthlyUsd: 12,
    minSeats: 1,
    generations_per_month: Number.POSITIVE_INFINITY,
    resume_links: 20,
    watchlist_companies: 50,
    custom_domain: true,
    accessible_pdf: true,
    multilingual_export: true,
    org_mode: false,
  },
  team: {
    id: "team",
    name: "Team",
    priceMonthlyUsd: 8,
    minSeats: 3,
    generations_per_month: Number.POSITIVE_INFINITY,
    resume_links: 50,
    watchlist_companies: 50,
    custom_domain: true,
    accessible_pdf: true,
    multilingual_export: true,
    org_mode: true,
  },
};

export const GRACE_PERIOD_DAYS = 7;
