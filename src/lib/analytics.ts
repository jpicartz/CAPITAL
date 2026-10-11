import { PLATFORM_IDS, type Listing, type PlatformId } from "./types";

/*
  "Resultados": visits and sales per day, per store, per product.

  This is DEMO DATA, and every screen that shows it says so. CAPITAL does not
  read store analytics yet (each store's API is on the roadmap), so the visits
  and most of the sales here are generated. Two things keep it honest and
  usable on stage:

  - it is deterministic: a number for (product, store, day) comes from a seeded
    generator, so the same screen shows the same figures after a reload and on
    every phone, and nothing depends on Math.random;
  - a sale simulated in the app is real app state and is added on top, so
    "Simulate a sale" moves these numbers the way a real order would.

  A product only has figures for stores it is actually listed on, and only
  from the day it was created.
*/

const DAY = 86_400_000;

/** Typical visits a day for one listing, and how many of 100 visitors buy. */
const TRAFFIC: Record<PlatformId, { visits: number; buy: number }> = {
  shopify: { visits: 6, buy: 2 },
  facebook: { visits: 13, buy: 1 },
  instagram: { visits: 15, buy: 0.8 },
  etsy: { visits: 10, buy: 1.6 },
  ebay: { visits: 8, buy: 1.3 },
  mercadolibre: { visits: 12, buy: 1.8 },
  whatnot: { visits: 4, buy: 2.2 },
  ubereats: { visits: 9, buy: 4 },
  doordash: { visits: 8, buy: 3.5 },
};

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32: a small seeded generator, the same sequence for the same seed everywhere. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Local midnight for a moment in time. */
export function dayStart(time: number): number {
  const d = new Date(time);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function dayNumber(start: number): number {
  const d = new Date(start);
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
}

const HISTORY_DAYS = 120;

/** Generated visits for one product in one store on one day. */
function visitsOn(listing: Listing, platform: PlatformId, day: number, now: number): number {
  const created = dayStart(listing.createdAt);
  const rand = seeded(hash(`${listing.id}|${platform}|${dayNumber(day)}`));
  const weekday = new Date(day).getDay();
  const weekend = weekday === 0 || weekday === 6 ? 1.3 : 1;
  // A new listing gets a short lift while stores show it as "new", and a
  // listing that stays up slowly gathers more visits, up to a point.
  const age = Math.round((day - created) / DAY);
  const fresh = age < 3 ? 1.5 : 1;
  const settled = Math.min(1.35, 0.8 + age * 0.018);
  // Each product has its own steady appeal, so the list isn't flat.
  const appeal = 0.6 + seeded(hash(`${listing.id}|appeal`))() * 0.9;
  let visits = TRAFFIC[platform].visits * weekend * fresh * settled * appeal * (0.65 + rand() * 0.7);
  // Today is still in progress, and the product may have gone up partway through it.
  if (day === dayStart(now)) visits *= Math.max(0.05, (now - Math.max(day, listing.createdAt)) / DAY);
  return Math.round(visits);
}

/**
 * Generated visits and sales for one product in one store, by day, from the
 * day it went up. Sales follow the visits: every so many visits, one buys, so
 * a busier week sells more instead of sales jumping around on their own.
 */
function history(listing: Listing, platform: PlatformId, now: number): Map<number, { visits: number; sales: number }> {
  const out = new Map<number, { visits: number; sales: number }>();
  const today = dayStart(now);
  const rate = TRAFFIC[platform].buy / 100;
  // Where in the "every so many visits" count this product starts.
  let owed = seeded(hash(`${listing.id}|${platform}|start`))();
  for (let day = Math.max(dayStart(listing.createdAt), today - HISTORY_DAYS * DAY); day <= today; day += DAY) {
    // Clocks change twice a year; land on the real midnight.
    day = dayStart(day + DAY / 2);
    const visits = visitsOn(listing, platform, day, now);
    owed += visits * rate;
    const sales = Math.floor(owed);
    owed -= sales;
    out.set(day, { visits, sales });
  }
  return out;
}

export interface DayStat {
  day: number;
  visits: number;
  sales: number;
}

export interface Money {
  currency: string;
  amount: number;
}

export interface StoreStat {
  platform: PlatformId;
  visits: number;
  sales: number;
}

export interface ProductStat {
  listing: Listing;
  visits: number;
  sales: number;
  revenue: number;
  currency: string | null;
}

export interface Analytics {
  range: number;
  days: DayStat[];
  visits: number;
  sales: number;
  /** Buyers per 100 visits; null with no visits. */
  conversion: number | null;
  /** Revenue per currency, largest first. Nothing is converted between currencies. */
  revenue: Money[];
  /** The same number of days just before this period; null unless a product was up for all of it. */
  previous: { visits: number; sales: number } | null;
  byStore: StoreStat[];
  byProduct: ProductStat[];
}

/** Stores a product is really on (posted, sold or shipped; not "ready to post"). */
function liveStores(listing: Listing): PlatformId[] {
  return PLATFORM_IDS.filter((p) => listing.platforms[p] && listing.platforms[p] !== "guided");
}

export function computeAnalytics(listings: Listing[], range: number, now: number): Analytics {
  const today = dayStart(now);
  const days: DayStat[] = Array.from({ length: range }, (_, i) => ({
    day: dayStart(today - (range - 1 - i) * DAY + DAY / 2),
    visits: 0,
    sales: 0,
  }));
  const first = days[0].day;
  const stores = new Map<PlatformId, StoreStat>();
  const money = new Map<string, number>();
  const byProduct: ProductStat[] = [];
  let before = { visits: 0, sales: 0 };
  let hadBefore = false;

  for (const listing of listings) {
    const live = liveStores(listing);
    if (live.length === 0) continue;
    const price = listing.draft.price.amount ?? 0;
    const currency = listing.draft.price.currency;
    const product: ProductStat = { listing, visits: 0, sales: 0, revenue: 0, currency };
    // Compare only against a period some product was up for from start to finish;
    // a product that appeared at the end of it would make any change look huge.
    if (dayStart(listing.createdAt) <= first - range * DAY) hadBefore = true;

    for (const platform of live) {
      const store = stores.get(platform) ?? { platform, visits: 0, sales: 0 };
      stores.set(platform, store);
      const past = history(listing, platform, now);
      const nothing = { visits: 0, sales: 0 };
      for (const stat of days) {
        const g = past.get(stat.day) ?? nothing;
        // A sale made in the app is real state, counted on the day and store it happened.
        const real = listing.sale?.platform === platform && dayStart(listing.sale.soldAt) === stat.day ? 1 : 0;
        const sales = g.sales + real;
        stat.visits += g.visits;
        stat.sales += sales;
        store.visits += g.visits;
        store.sales += sales;
        product.visits += g.visits;
        product.sales += sales;
      }
      for (let i = 1; i <= range; i++) {
        const g = past.get(dayStart(first - i * DAY + DAY / 2)) ?? nothing;
        before = { visits: before.visits + g.visits, sales: before.sales + g.sales };
      }
    }

    product.revenue = product.sales * price;
    if (currency && product.revenue > 0) money.set(currency, (money.get(currency) ?? 0) + product.revenue);
    byProduct.push(product);
  }

  const visits = days.reduce((sum, d) => sum + d.visits, 0);
  const sales = days.reduce((sum, d) => sum + d.sales, 0);
  return {
    range,
    days,
    visits,
    sales,
    conversion: visits > 0 ? (sales / visits) * 100 : null,
    revenue: [...money].map(([currency, amount]) => ({ currency, amount })).sort((a, b) => b.amount - a.amount),
    previous: hadBefore ? before : null,
    byStore: [...stores.values()].sort((a, b) => b.visits - a.visits),
    byProduct: byProduct.sort((a, b) => b.visits - a.visits),
  };
}

/** Percent change against the previous period, rounded; null when there is nothing to compare with. */
export function change(current: number, previous: number | undefined): number | null {
  if (previous == null || previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}
