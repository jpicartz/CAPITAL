"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

import { ConfirmSheet } from "@/components/ConfirmSheet";
import { salesText, visitsText } from "@/components/Charts";
import { Icon } from "@/components/Icon";
import { PriceResearchPanel } from "@/components/PriceResearch";
import { VariantPreview } from "@/components/VariantPreview";
import { Card, PlatformMark, Screen, TopBar, btn } from "@/components/ui";
import { computeAnalytics } from "@/lib/analytics";
import { currencyFor } from "@/lib/answers";
import { useHelpContext } from "@/lib/help";
import { lowerFirst, useLang, useT } from "@/lib/i18n";
import { deleteListing, unpublish } from "@/lib/listings";
import { PLATFORMS, formatPrice, isDelivery, platformMeta } from "@/lib/platforms";
import { queryFromDraft } from "@/lib/pricing";
import { publishTo } from "@/lib/publish";
import { updateListing, useAppState, useHydrated } from "@/lib/store";
import { PLATFORM_IDS, type PlatformId, type PlatformStatus } from "@/lib/types";

const STATUS_TONE: Record<PlatformStatus, string> = {
  guided: "bg-sand text-ink",
  listed: "bg-teal/15 text-teal",
  sold: "bg-accent text-deep",
  shipped: "bg-ok/15 text-ok",
};

export default function ItemPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const t = useT();
  const lang = useLang();
  const hydrated = useHydrated();
  const listing = useAppState((s) => s.listings.find((l) => l.id === id));
  const profile = useAppState((s) => s.profile);
  const [open, setOpen] = useState<PlatformId | null>(null);
  const [removing, setRemoving] = useState<PlatformId | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [now] = useState(() => Date.now());
  useHelpContext({ screen: "item", item: listing?.draft.item_name[lang] });

  if (!listing) {
    return (
      <Screen>
        <TopBar back="/products" />
        {hydrated && <p className="mt-10 text-center text-muted">—</p>}
      </Screen>
    );
  }

  const active = PLATFORM_IDS.filter((p) => listing.platforms[p]);
  const more = PLATFORMS.filter((p) => !listing.platforms[p.id]);
  const sale = listing.sale;
  const shipped = sale && listing.platforms[sale.platform] === "shipped";
  const price = formatPrice(listing.draft, lang);
  const stats = computeAnalytics([listing], 30, now).byProduct[0];

  return (
    <Screen wide>
      <TopBar back="/products" />

      <div className="lg:mt-4 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start lg:gap-14">
      <div className="min-w-0">
      <section className="rise mt-3 flex gap-4 lg:mt-0 lg:block">
        {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
        <img src={listing.photo} alt="" className="size-28 shrink-0 rounded-3xl object-cover lg:aspect-[4/3] lg:size-auto lg:w-full lg:rounded-none lg:border-b-4 lg:border-accent" />
        <div className="min-w-0 lg:mt-6">
          <h1 className="text-[22px] font-bold leading-snug text-deep lg:text-[34px] lg:leading-tight">{listing.draft.title[lang]}</h1>
          <span className="mt-3 hidden h-[2px] w-10 bg-accent lg:block" aria-hidden="true" />
          <p className="mt-1 text-[20px] font-extrabold tracking-tight text-ink lg:mt-3 lg:text-[26px]">{price ?? t("priceMissing")}</p>
        </div>
      </section>

      <div className="rise mt-4 flex gap-2">
        <Link href={`/item/${listing.id}/edit`} className={`${btn.ghost} flex-1`}>
          <Icon name="edit" size={18} />
          {t("edit")}
        </Link>
        <button type="button" className={`${btn.danger} flex-1`} onClick={() => setDeleting(true)}>
          <Icon name="close" size={18} />
          {t("deleteConfirm")}
        </button>
      </div>

      {sale && !shipped && (
        <div className="rise mt-5 rounded-3xl bg-deep p-4 text-cream">
          <p className="text-[22px] font-bold tracking-tight">
            {t("soldTitle", { item: lowerFirst(listing.draft.item_name[lang]) })}
          </p>
          <p className="mt-1 text-[14px] text-teal-soft">
            {t("soldSub", { platform: platformMeta(sale.platform).name, order: sale.orderNumber, city: sale.buyerCity })}
          </p>
          <Link href={`/item/${listing.id}/ship`} className={`${btn.accent} mt-4`}>
            <Icon name="truck" size={22} />
            {t(isDelivery(sale.platform) ? "prepNow" : "shipNow")}
          </Link>
        </div>
      )}

      {stats && (
        <Link
          href="/analytics"
          className="rise mt-4 flex items-center gap-3 rounded-2xl border border-line bg-card p-3 transition hover:border-deep/30"
        >
          <Icon name="chart" size={20} className="shrink-0 text-teal" />
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 text-[12px] font-bold uppercase tracking-wide text-muted">
              {t("itemStats")}
              <span className="rounded-full bg-peach px-2 py-0.5 text-[11px] normal-case tracking-normal text-accent-ink">{t("anDemo")}</span>
            </span>
            <span className="block text-[15px] font-semibold text-ink">
              {visitsText(t, stats.visits)} · {salesText(t, stats.sales)}
            </span>
          </span>
          <Icon name="chevron" size={18} className="shrink-0 text-muted" />
        </Link>
      )}

      {!sale && (
        <section className="rise mt-3">
          <PriceResearchPanel
            query={queryFromDraft(
              listing.draft,
              listing.productType,
              profile?.language ?? lang,
              listing.draft.price.currency ?? currencyFor("", profile),
            )}
            profile={profile}
            saved={listing.priceResearch}
            compact
            onResult={(priceResearch) => updateListing(listing.id, (l) => ({ ...l, priceResearch }))}
            onUse={(amount, currency) =>
              updateListing(listing.id, (l) => ({
                ...l,
                draft: { ...l.draft, price: { amount, currency }, missing: l.draft.missing.filter((m) => m.field !== "price") },
              }))
            }
          />
        </section>
      )}

      </div>

      <div className="min-w-0">
      <section className="mt-7 lg:mt-0">
        <h2 className="mb-3 text-[22px] font-bold tracking-tight text-deep lg:text-[28px]">{t("storesTitle")}</h2>
        <div className="flex flex-col gap-2.5">
          {active.map((p) => {
            const status = listing.platforms[p]!;
            return (
              <Card key={p} className="p-3">
                <div className="flex items-center gap-3">
                  <PlatformMark id={p} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] font-bold text-ink">{platformMeta(p).name}</span>
                    <span className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[12px] font-bold ${STATUS_TONE[status]}`}>
                      {t(`status_${status}`)}
                    </span>
                  </span>
                  {status === "guided" ? (
                    <Link href={`/item/${listing.id}/post/${p}`} className={`${btn.ghost} text-teal`}>
                      {t("finishPosting")}
                    </Link>
                  ) : status === "sold" ? (
                    <Link href={`/item/${listing.id}/ship`} className={`${btn.ghost} text-accent-ink`}>
                      {t(isDelivery(p) ? "prepNow" : "shipNow")}
                    </Link>
                  ) : (
                    <button type="button" className="px-2 text-[14px] font-bold text-teal" onClick={() => setOpen(open === p ? null : p)}>
                      {open === p ? t("hidePreview") : t("preview")}
                    </button>
                  )}
                  {(status === "guided" || status === "listed") && (
                    <button
                      type="button"
                      aria-label={t("removeFrom", { platform: platformMeta(p).name })}
                      title={t("removeFrom", { platform: platformMeta(p).name })}
                      onClick={() => setRemoving(p)}
                      className="grid size-9 shrink-0 place-items-center rounded-full text-muted hover:bg-sand/60 hover:text-[#b42318]"
                    >
                      <Icon name="close" size={17} />
                    </button>
                  )}
                </div>
                {open === p && <VariantPreview id={p} draft={listing.draft} />}
              </Card>
            );
          })}
        </div>
      </section>

      {more.length > 0 && (
        <section className="mt-7">
          <h2 className="mb-3 text-[19px] font-bold tracking-tight text-deep">{t("addStores")}</h2>
          <div className="flex flex-col gap-2">
            {more.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  publishTo(listing.id, [p.id]);
                  if (p.mode === "guided") router.push(`/item/${listing.id}/post/${p.id}`);
                }}
                className="flex items-center gap-3 rounded-2xl border border-dashed border-line bg-card/60 p-3 text-left active:bg-card"
              >
                <PlatformMark id={p.id} size={32} />
                <span className="flex-1 text-[15px] font-semibold text-ink">{p.name}</span>
                <Icon name="plus" size={20} className="text-teal" />
              </button>
            ))}
          </div>
        </section>
      )}

      <p className="mt-8 text-center text-[12px] text-muted lg:text-left">{t("demoNote")}</p>
      </div>
      </div>
      {removing && (
        <ConfirmSheet
          title={t("removeStoreTitle", { platform: platformMeta(removing).name })}
          body={t("removeStoreBody", { platform: platformMeta(removing).name })}
          confirmLabel={t("removeConfirm")}
          onClose={() => setRemoving(null)}
          onConfirm={() => {
            unpublish(listing.id, removing);
            setRemoving(null);
          }}
        />
      )}
      {deleting && (
        <ConfirmSheet
          title={t("deleteTitle")}
          body={t("deleteBody")}
          note={PLATFORM_IDS.some((p) => listing.platforms[p] === "sold") ? t("deleteSoldNote") : undefined}
          confirmLabel={t("deleteConfirm")}
          onClose={() => setDeleting(false)}
          onConfirm={() => {
            deleteListing(listing.id);
            router.replace("/products");
          }}
        />
      )}
    </Screen>
  );
}
