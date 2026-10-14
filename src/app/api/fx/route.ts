import { fail, rateLimited, requestAllowed } from "@/lib/server/guard";

/**
 * Today's exchange rates, for converting a price when the owner changes its
 * currency. From ExchangeRate-API's free daily feed (no key; their terms ask
 * for attribution, which the screen shows), cached here for six hours so a
 * room full of phones makes one upstream call.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SOURCE = "https://open.er-api.com/v6/latest/USD";
const KEEP_MS = 6 * 60 * 60 * 1000;

let cached: { at: number; body: { base: "USD"; rates: Record<string, number>; updated: string; source: string; sourceUrl: string } } | null = null;

export async function GET(request: Request) {
  if (!requestAllowed(request)) return fail(403, "Forbidden origin");
  if (rateLimited(request, 30)) return fail(429, "Too many requests");

  if (!cached || Date.now() - cached.at > KEEP_MS) {
    try {
      const res = await fetch(SOURCE, { cache: "no-store", signal: AbortSignal.timeout(8000) });
      const data = (await res.json()) as { result?: string; rates?: Record<string, number>; time_last_update_utc?: string };
      if (!res.ok || data.result !== "success" || !data.rates?.USD) throw new Error(`rates ${res.status}`);
      const rates = Object.fromEntries(Object.entries(data.rates).filter(([code, rate]) => /^[A-Z]{3}$/.test(code) && rate > 0));
      cached = {
        at: Date.now(),
        body: {
          base: "USD",
          rates,
          updated: data.time_last_update_utc ? new Date(data.time_last_update_utc).toISOString() : new Date().toISOString(),
          source: "ExchangeRate-API",
          sourceUrl: "https://www.exchangerate-api.com",
        },
      };
    } catch (error) {
      console.error("Exchange rates failed:", error);
      // A stale rate beats none; the screen shows its date.
      if (!cached) return fail(503, "Exchange rates unavailable");
    }
  }

  return Response.json(cached.body, { headers: { "Cache-Control": "private, max-age=3600" } });
}
