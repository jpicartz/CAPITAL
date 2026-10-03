"use client";

import { prefetchShipGuide } from "./actions";
import { platformMeta } from "./platforms";
import { updateListing } from "./store";
import type { PlatformId } from "./types";

/**
 * Simulated publishing. Connected stores are "listed" straight away (in real
 * life: a draft created through the partner API, approved by the owner).
 * Guided stores wait until the owner finishes copying and pasting.
 */
export function publishTo(listingId: string, platforms: PlatformId[]) {
  updateListing(listingId, (l) => {
    const next = { ...l.platforms };
    for (const p of platforms) {
      if (next[p]) continue;
      next[p] = platformMeta(p).mode === "connected" ? "listed" : "guided";
    }
    return { ...l, platforms: next };
  });
  void prefetchShipGuide(listingId);
}

export function markGuidedDone(listingId: string, platform: PlatformId) {
  updateListing(listingId, (l) => ({ ...l, platforms: { ...l.platforms, [platform]: "listed" } }));
  void prefetchShipGuide(listingId);
}
