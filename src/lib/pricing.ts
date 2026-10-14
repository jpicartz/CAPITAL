import type { Bi } from "./productTypes";
import type { ListingDraft } from "./schema";

/*
  Price research: what similar products are listed for right now, plus the
  owner's own cost floor.

  Two honest limits, both stated on screen:
  - these are ASKING prices from live listings, not what things sold for;
  - every comparable must come from a search result the server actually
    received. A price or link the AI can't point to is dropped (see
    /api/price-research), so the list can be short, but it is never made up.

  The numbers shown (range, typical price) are computed here from the kept
  comparables, not taken from the AI's arithmetic.
*/

export interface PriceComparable {
  /** What the listing is, in both languages. (Results saved before Oct 14 have the listing's own title as one string.) */
  title: Bi | string;
  price: number;
  store: string;
  url: string;
  /** Same kind of item, made the same way, similar size and material. */
  close: boolean;
}

export interface PriceResearch {
  currency: string;
  comparables: PriceComparable[];
  low: number | null;
  high: number | null;
  /** The middle of the close comparables (of all of them when fewer than three are close). */
  typical: number | null;
  suggested: number | null;
  note: Bi;
  searchedAt: number;
  source: "ai" | "backup";
}

/** What the research is about. Facts are short phrases ("Cuero vacuno", "30 × 25 cm"). */
export interface PriceQuery {
  name: string;
  typeId: string;
  facts: string[];
  currency: string;
}

export const MIN_COMPARABLES = 3;

export function comparableTitle(c: PriceComparable, lang: "es" | "en"): string {
  return typeof c.title === "string" ? c.title : c.title[lang];
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** A price people actually type: 4,480 -> 4,500; 233 -> 230; 28.4 -> 28. */
export function roundPrice(value: number): number {
  if (value >= 2000) return Math.round(value / 100) * 100;
  if (value >= 200) return Math.round(value / 10) * 10;
  if (value >= 50) return Math.round(value / 5) * 5;
  return Math.round(value);
}

/** Range, typical price and a safe suggestion from the comparables that were kept. */
export function summarize(comparables: PriceComparable[], proposed: number | null) {
  const prices = comparables.map((c) => c.price);
  if (prices.length === 0) return { low: null, high: null, typical: null, suggested: null };
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  const close = comparables.filter((c) => c.close).map((c) => c.price);
  const typical = median(close.length >= MIN_COMPARABLES ? close : prices);
  // The AI weighs which listings are most alike. When it found none close enough
  // to suggest a price, there is no suggestion; when its number falls outside
  // what was found, the typical price stands in for it.
  const inRange = proposed != null && proposed >= low && proposed <= high;
  const suggested =
    comparables.length >= MIN_COMPARABLES && proposed != null ? roundPrice(inRange ? proposed : (typical ?? low)) : null;
  return { low, high, typical, suggested };
}

export interface CostInputs {
  materials: number;
  hours: number;
  hourlyRate: number;
  /** What the store keeps, in percent (the owner types it; no fee tables are guessed). */
  feePercent: number;
}

/**
 * The lowest price that covers materials, the owner's time and the store's
 * cut: (materials + hours × rate) ÷ (1 − fee). Null until there is a cost.
 */
export function costFloor({ materials, hours, hourlyRate, feePercent }: CostInputs): number | null {
  const cost = Math.max(0, materials) + Math.max(0, hours) * Math.max(0, hourlyRate);
  if (!(cost > 0)) return null;
  const fee = Math.min(Math.max(feePercent, 0), 90) / 100;
  return cost / (1 - fee);
}

/** The research question for a written listing: its name and its facts, minus stock counts. */
export function queryFromDraft(draft: ListingDraft, typeId: string | undefined, lang: "es" | "en", currency: string): PriceQuery {
  return {
    name: draft.item_name[lang],
    typeId: typeId ?? "other",
    facts: draft.attributes.filter((a) => a.key !== "quantity").map((a) => a[lang]),
    currency,
  };
}

export const priceKey = (q: PriceQuery) => `${q.currency}|${q.typeId}|${q.name}|${q.facts.join(";")}`;
