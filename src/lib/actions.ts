"use client";

import { AiError, generateShipGuide } from "./ai";
import { demoSale } from "./demo";
import { getState, setState, updateListing } from "./store";
import { PLATFORM_IDS, type Listing, type PlatformId } from "./types";

/* State changes that more than one screen triggers. */

const guidesInFlight = new Set<string>();

/** The store the simulated sale happens on: Shopify if listed there, else the first listed store. */
function salePlatform(listing: Listing): PlatformId | null {
  const listed = PLATFORM_IDS.filter((p) => listing.platforms[p] === "listed");
  if (listed.length === 0) return null;
  return listed.includes("shopify") ? "shopify" : listed[0];
}

/**
 * Write the shipping guide as soon as an item is posted. A full guide takes
 * Claude 20-35 seconds; the demo sale (store and buyer) is predictable, so
 * doing it now means the guide is already there when the presenter taps the
 * sale notification.
 */
export async function prefetchShipGuide(listingId: string) {
  const listing = getState().listings.find((l) => l.id === listingId);
  const platform = listing && salePlatform(listing);
  if (!listing || !platform || listing.sale) return;
  if (listing.shipGuidePrefetch?.platform === platform) return;
  const key = `${listingId}:${platform}`;
  if (guidesInFlight.has(key)) return;
  guidesInFlight.add(key);
  try {
    const sale = demoSale(getState().profile, platform);
    const result = await generateShipGuide(listing, sale, getState().profile);
    updateListing(listingId, (l) => {
      // If the sale already fired while this ran, hand the guide straight over.
      if (l.sale?.platform === platform && !l.shipGuide) {
        return { ...l, shipGuide: result.value, shipGuideSource: result.source, shipGuideError: undefined };
      }
      return { ...l, shipGuidePrefetch: { platform, guide: result.value, source: result.source } };
    });
  } catch {
    // Quietly: this was only a head start. If the sale already fired and is
    // waiting on us, ensureShipGuide below takes over.
    const current = getState().listings.find((l) => l.id === listingId);
    if (current?.sale?.platform === platform && !current.shipGuide) {
      guidesInFlight.delete(key);
      void ensureShipGuide(listingId);
    }
  } finally {
    guidesInFlight.delete(key);
  }
}

/** Fetch the shipping guide for a sold listing, once. Safe to call repeatedly. */
export async function ensureShipGuide(listingId: string) {
  const listing = getState().listings.find((l) => l.id === listingId);
  if (!listing?.sale || listing.shipGuide) return;
  // A prefetch for this store is already running; it delivers on finish.
  if (guidesInFlight.has(listingId) || guidesInFlight.has(`${listingId}:${listing.sale.platform}`)) return;
  guidesInFlight.add(listingId);
  updateListing(listingId, (l) => ({ ...l, shipGuideError: undefined }));
  try {
    const result = await generateShipGuide(listing, listing.sale, getState().profile);
    updateListing(listingId, (l) => ({ ...l, shipGuide: result.value, shipGuideSource: result.source }));
  } catch (error) {
    const e = error instanceof AiError ? error : new AiError(null, String(error));
    updateListing(listingId, (l) => ({ ...l, shipGuideError: { status: e.status, message: e.message } }));
  } finally {
    guidesInFlight.delete(listingId);
  }
}

/**
 * Pretend a buyer just paid. Picks the newest listed item, preferring Shopify
 * because that is the store the demo script sells on. Returns the listing id,
 * or null when nothing is listed yet.
 */
export function simulateSale(): string | null {
  const { listings, profile } = getState();
  const listing = listings.find((l) => salePlatform(l) !== null);
  if (!listing) return null;
  const platform = salePlatform(listing)!;
  const ready = listing.shipGuidePrefetch?.platform === platform ? listing.shipGuidePrefetch : undefined;

  updateListing(listing.id, (l) => ({
    ...l,
    sale: demoSale(profile, platform),
    platforms: { ...l.platforms, [platform]: "sold" },
    shipGuide: ready?.guide,
    shipGuideSource: ready?.source,
    shipGuideError: undefined,
    shipStep: 0,
  }));
  setState((s) => ({ ...s, notification: listing.id }));

  // Normally the prefetch already wrote it; if not, start now.
  void ensureShipGuide(listing.id);
  return listing.id;
}

/** Keep the last real AI results as the offline fallback. */
export function saveBackupFromLatest(): boolean {
  // The newest product the owner listed themselves, not one of the demo account's samples.
  const latest = getState().listings.find((l) => !l.sample);
  if (!latest) return false;
  setState((s) => ({
    ...s,
    demo: {
      ...s.demo,
      backupListing: latest.originalDraft,
      backupUnderstanding: latest.understanding ?? s.demo.backupUnderstanding,
      backupPriceResearch: latest.priceResearch?.source === "ai" ? latest.priceResearch : s.demo.backupPriceResearch,
      backupGuide: latest.shipGuide ?? latest.shipGuidePrefetch?.guide ?? s.demo.backupGuide,
    },
  }));
  return true;
}
