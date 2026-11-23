"use client";

import Link from "next/link";

import { useLang, useT } from "@/lib/i18n";
import { formatPrice } from "@/lib/platforms";
import { PLATFORM_IDS, type Listing, type PlatformStatus } from "@/lib/types";

import { PlatformMark } from "./ui";

/** The most advanced status across a listing's stores. */
export function listingStatus(listing: Listing): PlatformStatus {
  const all = PLATFORM_IDS.map((p) => listing.platforms[p]).filter(Boolean);
  if (all.includes("sold")) return "sold";
  if (all.includes("shipped")) return "shipped";
  if (all.includes("listed")) return "listed";
  return "guided";
}

const TONE: Record<PlatformStatus, string> = {
  sold: "bg-accent text-deep",
  shipped: "bg-ok text-white",
  listed: "bg-teal text-white",
  guided: "bg-card/95 text-accent-ink",
};

export function StatusBadge({ status }: { status: PlatformStatus }) {
  const t = useT();
  return <span className={`rounded-full px-2.5 py-1 text-[12px] font-bold shadow-sm ${TONE[status]}`}>{t(`status_${status}`)}</span>;
}

/** Product grid card, as in the teammate's "My Products" mock. */
export function ProductCard({ listing }: { listing: Listing }) {
  const t = useT();
  const lang = useLang();
  const stores = PLATFORM_IDS.filter((p) => listing.platforms[p]);
  return (
    <Link
      href={`/item/${listing.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-card transition hover:border-deep/25 hover:shadow-sm"
    >
      <div className="relative aspect-square overflow-hidden border-b-[3px] border-accent bg-sand/40">
        {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
        <img src={listing.photo} alt="" className="size-full object-cover transition group-hover:scale-[1.02]" />
        <span className="absolute left-3 top-3">
          <StatusBadge status={listingStatus(listing)} />
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <p className="line-clamp-2 text-[16px] font-bold leading-snug text-ink">{listing.draft.title[lang]}</p>
        <p className="text-[19px] font-extrabold tracking-tight text-deep">{formatPrice(listing.draft, lang) ?? t("priceMissing")}</p>
        {stores.length > 0 && (
          <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
            {stores.map((p) => (
              <PlatformMark key={p} id={p} size={24} />
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
