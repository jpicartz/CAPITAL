"use client";

import { generateShipGuide } from "./ai";
import { demoSale } from "./demo";
import { getState, setState, updateListing } from "./store";
import { PLATFORM_IDS, type PlatformId } from "./types";

/* State changes that more than one screen triggers. */

const guidesInFlight = new Set<string>();

/** Fetch the shipping guide for a sold listing, once. Safe to call repeatedly. */
export async function ensureShipGuide(listingId: string) {
  const listing = getState().listings.find((l) => l.id === listingId);
  if (!listing?.sale || listing.shipGuide || guidesInFlight.has(listingId)) return;
  guidesInFlight.add(listingId);
  try {
    const result = await generateShipGuide(listing, getState().profile);
    updateListing(listingId, (l) => ({ ...l, shipGuide: result.value, shipGuideSource: result.source }));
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
  const listing = listings.find((l) => PLATFORM_IDS.some((p) => l.platforms[p] === "listed"));
  if (!listing) return null;

  const listed = PLATFORM_IDS.filter((p) => listing.platforms[p] === "listed");
  const platform: PlatformId = listed.includes("shopify") ? "shopify" : listed[0];

  updateListing(listing.id, (l) => ({
    ...l,
    sale: demoSale(profile, platform),
    platforms: { ...l.platforms, [platform]: "sold" },
    shipGuide: undefined,
    shipGuideSource: undefined,
    shipStep: 0,
  }));
  setState((s) => ({ ...s, notification: listing.id }));

  // Start writing the guide now; it's usually ready by the time the presenter
  // finishes talking about the notification.
  void ensureShipGuide(listing.id);
  return listing.id;
}

/** Keep the last real AI results as the offline fallback. */
export function saveBackupFromLatest(): boolean {
  const latest = getState().listings[0];
  if (!latest) return false;
  setState((s) => ({
    ...s,
    demo: {
      ...s.demo,
      backupListing: latest.originalDraft,
      backupGuide: latest.shipGuide ?? s.demo.backupGuide,
    },
  }));
  return true;
}
