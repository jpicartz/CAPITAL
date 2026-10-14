"use client";

import { applyInterview } from "./answers";
import { GOLDEN_GUIDE, GOLDEN_LISTING, demoPriceResearch, offlineUnderstanding } from "./demo";
import { base64Of } from "./image";
import { PLATFORMS } from "./platforms";
import { priceKey, type PriceQuery, type PriceResearch } from "./pricing";
import type { Interview, Understanding } from "./productTypes";
import type { ListingDraft, ShipGuide } from "./schema";
import { getState } from "./store";
import type { Listing, Profile, Sale } from "./types";

/*
  Client side of the AI calls.

  Demo mode skips the network on purpose and returns the saved example (the
  stage safety net). Otherwise a call is tried twice and, if it still fails,
  throws an AiError so the screen can say so and offer "try again" or "use
  the demo example". It never silently swaps in the example: that example is
  one specific leather bag, and showing it for someone else's product is
  worse than an honest error.
*/

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface Result<T> {
  value: T;
  source: "ai" | "backup";
  ms: number;
}

export class AiError extends Error {
  /** HTTP status, or null when the request never got an answer (offline, timeout). */
  constructor(
    readonly status: number | null,
    message: string,
  ) {
    super(message);
  }
}

async function postJson<T>(url: string, body: unknown, signal: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch {
    throw new AiError(null, signal.aborted ? "timeout" : "offline");
  }
  if (!res.ok) {
    const detail = await res
      .json()
      .then((j: { error?: string }) => j.error ?? "")
      .catch(() => "");
    throw new AiError(res.status, detail || `HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

async function run<T>(
  call: (signal: AbortSignal) => Promise<T>,
  demo: T,
  { timeoutMs, minMs }: { timeoutMs: number; minMs: number },
): Promise<Result<T>> {
  const started = Date.now();
  const finish = async (value: T, source: Result<T>["source"]) => {
    const elapsed = Date.now() - started;
    // Let the narration play: an instant result reads as fake on stage.
    if (elapsed < minMs) await sleep(minMs - elapsed);
    return { value, source, ms: Date.now() - started };
  };

  if (getState().demo.demoMode) return finish(demo, "backup");

  let lastError: AiError = new AiError(null, "offline");
  for (let attempt = 1; attempt <= 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await finish(await call(controller.signal), "ai");
    } catch (error) {
      lastError = error instanceof AiError ? error : new AiError(null, String(error));
      console.warn(`AI call failed (attempt ${attempt}):`, lastError.status, lastError.message);
      // A 4xx won't change on retry (bad input, refused, blocked origin).
      if (lastError.status !== null && lastError.status < 500) break;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}

/** The saved example: the rehearsal backup if one was saved, else the built-in leather bag. */
export function demoListing(): ListingDraft {
  return getState().demo.backupListing ?? GOLDEN_LISTING;
}

export function demoGuide(): ShipGuide {
  return getState().demo.backupGuide ?? GOLDEN_GUIDE;
}

const profileFacts = (profile: Profile | null) =>
  profile && {
    businessName: profile.businessName,
    businessType: profile.businessType,
    location: profile.location,
    language: profile.language,
    currency: profile.currency,
  };

/**
 * The first look: what kind of product it is, what was already said, and the
 * few questions to ask before writing. Offline demo mode answers from the
 * saved example and the playbook, with no network.
 */
export function understandItem(photo: string, description: string, profile: Profile | null) {
  return run(
    async (signal) =>
      (
        await postJson<{ understanding: Understanding }>(
          "/api/understand",
          { image: base64Of(photo), transcript: description, profile: profileFacts(profile) },
          signal,
        )
      ).understanding,
    offlineUnderstanding(getState().demo.backupUnderstanding),
    { timeoutMs: 25_000, minMs: 2_200 },
  );
}

export function generateListing(photo: string, description: string, profile: Profile | null, interview?: Interview) {
  return run(
    async (signal) =>
      (
        await postJson<{ draft: ListingDraft }>(
          "/api/listing",
          { image: base64Of(photo), transcript: description, profile: profileFacts(profile), interview },
          signal,
        )
      ).draft,
    // The saved example has no AI to weave the answers in; add them as given.
    applyInterview(demoListing(), interview),
    { timeoutMs: 45_000, minMs: 4_500 },
  );
}

const priceRuns = new Map<string, Promise<PriceResearch>>();

/**
 * What similar products are listed for right now. One request per item and
 * currency: the questions screen starts it early, and the "Research prices"
 * button picks up the same request instead of searching twice. A failed run
 * is forgotten so "Search again" really searches again.
 */
export function researchPrice(query: PriceQuery, profile: Profile | null): Promise<PriceResearch> {
  const key = priceKey(query);
  let running = priceRuns.get(key);
  if (!running) {
    running = run(
      async (signal) =>
        (
          await postJson<{ research: PriceResearch }>(
            "/api/price-research",
            {
              item: { name: query.name, typeId: query.typeId, facts: query.facts },
              location: profile?.location,
              stores: PLATFORMS.filter((p) => getState().channels[p.id]).map((p) => p.name),
              currency: query.currency,
            },
            signal,
          )
        ).research,
      demoPriceResearch(query.currency, getState().demo.backupPriceResearch),
      { timeoutMs: 45_000, minMs: 1_200 },
    ).then((result) => ({ ...result.value, source: result.source }));
    priceRuns.set(key, running);
    running.catch(() => priceRuns.delete(key));
  }
  return running;
}

/** The research already done for this item and currency in this session, if any. */
export function forgetPriceResearch(query: PriceQuery) {
  priceRuns.delete(priceKey(query));
}

export interface InsightInput {
  range: number;
  visits: number;
  sales: number;
  previous: { visits: number; sales: number } | null;
  stores: { name: string; visits: number; sales: number }[];
  /** `stores`: where the product is already posted, so the note doesn't suggest posting it there again. */
  products: { name: string; visits: number; sales: number; stores: string[] }[];
}

const insights = new Map<string, Promise<{ es: string; en: string }>>();

/**
 * The AI's note on the results screen, asked once per set of numbers. Throws
 * AiError (and in offline demo mode, always): the screen then keeps the plain
 * sentence it worked out itself from the same numbers.
 */
export function readResults(input: InsightInput): Promise<{ es: string; en: string }> {
  if (getState().demo.demoMode) return Promise.reject(new AiError(null, "offline"));
  const key = JSON.stringify(input);
  let running = insights.get(key);
  if (!running) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);
    running = postJson<{ insight: { es: string; en: string } }>("/api/insights", input, controller.signal)
      .then((r) => r.insight)
      .finally(() => clearTimeout(timer));
    insights.set(key, running);
    running.catch(() => insights.delete(key));
  }
  return running;
}

export function generateShipGuide(listing: Listing, sale: Sale, profile: Profile | null) {
  const details = listing.draft.attributes.map((a) => `${a.key}: ${a.en}`).join("; ");
  return run(
    async (signal) =>
      (
        await postJson<{ guide: ShipGuide }>(
          "/api/ship-guide",
          {
            platform: sale.platform,
            item: { name: `${listing.draft.item_name.en} (${listing.draft.title.en})`, details },
            sale,
            // Where it actually ships from, if the owner said; otherwise where the business is.
            profile: profile && { location: listing.shipFrom?.place ?? profile.location, businessName: profile.businessName },
          },
          signal,
        )
      ).guide,
    demoGuide(),
    { timeoutMs: 60_000, minMs: 1_200 },
  );
}

/** A short, plain reason for the error screen. */
export function errorReason(error: unknown, lang: "es" | "en"): string {
  const e = error instanceof AiError ? error : new AiError(null, "offline");
  const es = lang === "es";
  if (e.status === null) return e.message === "timeout" ? (es ? "La IA tardó demasiado." : "The AI took too long.") : es ? "No hay conexión a internet." : "No internet connection.";
  if (e.message === "AI not configured") return es ? "Falta la clave de la IA en el servidor." : "The server has no AI key set.";
  if (e.status === 429 || e.status === 503) return es ? "La IA está ocupada en este momento." : "The AI is busy right now.";
  return es ? "La IA no pudo responder." : "The AI couldn't respond.";
}

export interface HelpTurn {
  role: "user" | "assistant";
  text: string;
}

export interface HelpAnswer {
  answer: string;
  source_ids: string[];
  follow_ups: string[];
}

/**
 * Ask the "Help me" assistant. Tried even in demo mode: there is no saved
 * answer to fall back on, and an offline phone fails fast. Throws AiError so
 * the panel can show official help links instead.
 */
export async function askHelp(
  question: string,
  history: HelpTurn[],
  context: Record<string, string | undefined>,
  lang: "es" | "en",
): Promise<HelpAnswer> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);
  try {
    return await postJson<HelpAnswer>("/api/help", { question, history, context, lang }, controller.signal);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Translate edited listing fields into the other language. Throws AiError;
 * the edit screen then saves the edited language and says the other one
 * wasn't updated.
 */
export async function translateFields(from: "es" | "en", fields: { key: string; text: string }[]): Promise<Record<string, string>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);
  try {
    return (await postJson<{ translated: Record<string, string> }>("/api/translate", { from, fields }, controller.signal)).translated;
  } finally {
    clearTimeout(timer);
  }
}

/** "Improve with AI": a selling description in both languages, from the listing's own facts. */
export async function improveDescription(input: {
  lang: "es" | "en";
  title: string;
  description: string;
  details: string[];
  category: string;
  business?: { name?: string; type?: string; location?: string };
}): Promise<{ es: string; en: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45_000);
  try {
    return (await postJson<{ description: { es: string; en: string } }>("/api/copywrite", input, controller.signal)).description;
  } finally {
    clearTimeout(timer);
  }
}
