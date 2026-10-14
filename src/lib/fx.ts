"use client";

import { formatMoney } from "./platforms";
import type { Lang } from "./types";

/*
  Converting a price when the owner changes its currency.

  A listing's price is a number and a currency together. Changing only the
  currency turned $U 7,900 into US$ 7,900, forty times the price. When a
  price that already exists changes currency, it is converted at today's
  rate, the screen says so with the rate and its date, and the owner can
  undo. A number the owner just typed is different: picking its currency
  says what the number means, so it is left alone.
*/

export interface Rates {
  base: "USD";
  rates: Record<string, number>;
  updated: string;
  source: string;
  sourceUrl: string;
}

let loading: Promise<Rates> | null = null;

/** Today's rates, fetched once per session; a failed fetch is forgotten so the next try fetches again. */
export function loadRates(): Promise<Rates> {
  if (!loading) {
    loading = fetch("/api/fx")
      .then(async (res) => {
        if (!res.ok) throw new Error(`fx ${res.status}`);
        return (await res.json()) as Rates;
      })
      .catch((error) => {
        loading = null;
        throw error;
      });
  }
  return loading;
}

/** How many units of `to` one unit of `from` buys. */
export function rateBetween(from: string, to: string, rates: Rates): number | null {
  const a = rates.rates[from];
  const b = rates.rates[to];
  return a && b ? b / a : null;
}

/** Currencies people price in whole units (and round to tens once prices reach the thousands). */
const WHOLE = new Set(["UYU", "ARS", "CLP", "COP", "MXN", "PYG", "JPY"]);

/** A converted price as someone would actually write it: $U 7,880 not 7,883.4; US$ 196 not 196.43; US$ 24.90 stays. */
export function tidyPrice(value: number, currency: string): number {
  if (WHOLE.has(currency)) return value >= 1000 ? Math.round(value / 10) * 10 : Math.round(value);
  return value >= 100 ? Math.round(value) : Math.round(value * 100) / 100;
}

export function convertPrice(amount: number, from: string, to: string, rates: Rates): number | null {
  const rate = rateBetween(from, to, rates);
  return rate == null ? null : tidyPrice(amount * rate, to);
}

/** "US$ 1 = $U 40,22": always one unit of the stronger currency, so the figure stays readable. */
export function rateLabel(from: string, to: string, rates: Rates, lang: Lang): string {
  const rate = rateBetween(from, to, rates);
  if (rate == null) return "";
  const two = (n: number) => Math.round(n * 100) / 100;
  return rate >= 1
    ? `${formatMoney(1, from, lang)} = ${formatMoney(two(rate), to, lang)}`
    : `${formatMoney(1, to, lang)} = ${formatMoney(two(1 / rate), from, lang)}`;
}

export function ratesDate(rates: Rates, lang: Lang): string {
  // The feed publishes at midnight UTC; show that day, not the evening before in the Americas.
  return new Date(rates.updated).toLocaleDateString(lang === "es" ? "es-UY" : "en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
