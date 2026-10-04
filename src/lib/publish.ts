"use client";

import { prefetchShipGuide } from "./actions";
import { platformMeta } from "./platforms";
import { setState, updateListing } from "./store";
import type { PlatformId } from "./types";

/**
 * Simulated publishing. Connected stores are "listed" straight away (in real
 * life: a draft created through the partner API, approved by the owner).
 * Guided stores wait until the owner finishes copying and pasting.
 */
export function publishTo(listingId: string, platforms: PlatformId[]) {
  // Posting to a store that isn't set up yet sets it up in the same step, so
  // the demo never detours through Settings.
  setState((s) => {
    const channels = { ...s.channels };
    for (const p of platforms) channels[p] ??= platformMeta(p).mode === "connected" ? "connected" : "guided";
    return { ...s, channels };
  });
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
