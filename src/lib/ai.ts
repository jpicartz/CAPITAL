"use client";

import { GOLDEN_GUIDE, GOLDEN_LISTING } from "./demo";
import { base64Of } from "./image";
import type { ListingDraft, ShipGuide } from "./schema";
import { getState } from "./store";
import type { Listing, Profile } from "./types";

/*
  Client side of the AI calls. Every call has the same contract: it always
  resolves with something showable. Demo mode skips the network; any failure
  (no wifi, timeout, API error) falls back to the saved backup, and the caller
  is told which one it got so the presenter can see it, discreetly.
*/

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface Result<T> {
  value: T;
  source: "ai" | "backup";
  ms: number;
}

async function withFallback<T>(
  call: (signal: AbortSignal) => Promise<T>,
  backup: T,
  { timeoutMs, minMs }: { timeoutMs: number; minMs: number },
): Promise<Result<T>> {
  const started = Date.now();
  const finish = async (value: T, source: Result<T>["source"]) => {
    const elapsed = Date.now() - started;
    // Let the narration play: an instant result reads as fake on stage.
    if (elapsed < minMs) await sleep(minMs - elapsed);
    return { value, source, ms: Date.now() - started };
  };

  if (getState().demo.demoMode) return finish(backup, "backup");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await finish(await call(controller.signal), "ai");
  } catch (error) {
    console.warn("AI call failed, using backup:", error);
    return finish(backup, "backup");
  } finally {
    clearTimeout(timer);
  }
}

async function postJson<T>(url: string, body: unknown, signal: AbortSignal): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return (await res.json()) as T;
}

export function generateListing(photo: string, transcript: string, profile: Profile | null) {
  const backup = getState().demo.backupListing ?? GOLDEN_LISTING;
  return withFallback(
    async (signal) =>
      (
        await postJson<{ draft: ListingDraft }>(
          "/api/listing",
          {
            image: base64Of(photo),
            transcript,
            profile: profile && {
              businessName: profile.businessName,
              businessType: profile.businessType,
              location: profile.location,
              language: profile.language,
            },
          },
          signal,
        )
      ).draft,
    backup,
    { timeoutMs: 45_000, minMs: 4_500 },
  );
}

export function generateShipGuide(listing: Listing, profile: Profile | null) {
  const backup = getState().demo.backupGuide ?? GOLDEN_GUIDE;
  const sale = listing.sale!;
  const details = listing.draft.attributes.map((a) => `${a.key}: ${a.en}`).join("; ");
  return withFallback(
    async (signal) =>
      (
        await postJson<{ guide: ShipGuide }>(
          "/api/ship-guide",
          {
            platform: sale.platform,
            item: { name: `${listing.draft.item_name.en} (${listing.draft.title.en})`, details },
            sale,
            profile: profile && { location: profile.location, businessName: profile.businessName },
          },
          signal,
        )
      ).guide,
    backup,
    { timeoutMs: 45_000, minMs: 1_200 },
  );
}
