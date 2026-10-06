"use client";

import { prefetchShipGuide } from "./actions";
import type { ListingDraft } from "./schema";
import { setState, updateListing } from "./store";
import type { PlatformId } from "./types";

/* Editing and removing products. Store changes are simulated, like posting. */

/** Remove a product from CAPITAL (and, in the demo story, from every store). */
export function deleteListing(id: string) {
  setState((s) => ({
    ...s,
    listings: s.listings.filter((l) => l.id !== id),
    notification: s.notification === id ? null : s.notification,
  }));
}

/** Take a product off one store. A store with a sale on it stays. */
export function unpublish(id: string, platform: PlatformId) {
  updateListing(id, (l) => {
    const status = l.platforms[platform];
    if (status === "sold" || status === "shipped") return l;
    const platforms = { ...l.platforms };
    delete platforms[platform];
    const guidedCopied = { ...l.guidedCopied };
    delete guidedCopied[platform];
    return {
      ...l,
      platforms,
      guidedCopied,
      shipGuidePrefetch: l.shipGuidePrefetch?.platform === platform ? undefined : l.shipGuidePrefetch,
    };
  });
  // The sale may now happen on a different store: write its guide.
  void prefetchShipGuide(id);
}

/** Save an edited draft. The prefetched guide described the old item, so it's redone. */
export function saveDraft(id: string, draft: ListingDraft, photo?: string) {
  updateListing(id, (l) => ({
    ...l,
    draft,
    photo: photo ?? l.photo,
    shipGuidePrefetch: l.sale ? l.shipGuidePrefetch : undefined,
  }));
  void prefetchShipGuide(id);
}
