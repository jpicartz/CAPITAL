"use client";

import Link from "next/link";
import { useState } from "react";

import { ChannelCard, SetupSheet } from "@/components/Channels";
import { Icon } from "@/components/Icon";
import { ProductCard } from "@/components/Products";
import { btn } from "@/components/ui";
import { computeAnalytics } from "@/lib/analytics";
import { useHelpContext } from "@/lib/help";
import { useLang, useT } from "@/lib/i18n";
import { PLATFORMS, formatMoney } from "@/lib/platforms";
import { useAppState, useHydrated } from "@/lib/store";
import type { PlatformId } from "@/lib/types";

function greetingKey(): "goodMorning" | "goodAfternoon" | "goodEvening" {
  const hour = new Date().getHours();
  return hour < 12 ? "goodMorning" : hour < 19 ? "goodAfternoon" : "goodEvening";
}

/*
  Home, in the deck's terms: a navy band like its title slides, the maker's
  own latest piece framed like the deck's photo cards, and the week told as
  one sentence instead of a row of tiles.
*/
export default function Home() {
  const t = useT();
  const lang = useLang();
  const profile = useAppState((s) => s.profile);
  const listings = useAppState((s) => s.listings);
  const [setup, setSetup] = useState<PlatformId | null>(null);
  const hydrated = useHydrated();
  const [now] = useState(() => Date.now());
  useHelpContext({ screen: "home" });

  const toShip = listings.filter((l) => l.sale && l.platforms[l.sale.platform] === "sold").length;
  const tip = listings[0]?.draft.photo_tip[lang] ?? t("tipDefault");
  const week = computeAnalytics(listings, 7, now);
  const earned = week.revenue[0];
  const latest = listings[0];
  const city = profile?.location.split(",")[0]?.trim();

  return (
    <main className="mx-auto w-full max-w-[1320px] px-4 pb-32 pt-4 lg:px-12 lg:pb-16 lg:pt-10">
      <section className="rise relative overflow-hidden rounded-md bg-deep text-white">
        {latest && (
          // The newest piece, behind the navy like the deck's photo slides (phone only; the laptop frames it instead).
          // eslint-disable-next-line @next/next/no-img-element -- local data URL
          <img src={latest.photo} alt="" className="absolute inset-0 size-full object-cover opacity-50 mix-blend-multiply lg:hidden" />
        )}
        <div className="relative grid gap-8 p-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-center lg:gap-12 lg:p-12">
          <div>
            <h1 className="text-[34px] font-bold leading-[1.05] lg:text-[54px]">
              {t(greetingKey(), { name: profile?.name.split(" ")[0] ?? "" })}
            </h1>
            <span className="mt-4 block h-[2px] w-12 bg-accent" aria-hidden="true" />
            {profile && (
              <p className="mt-4 font-voice text-[17px] italic text-white/80 lg:text-[19px]">
                {[profile.businessName, city].filter(Boolean).join(" · ")}
              </p>
            )}

            {hydrated && week.byProduct.length > 0 ? (
              <Link href="/analytics" className="group mt-6 block max-w-[560px]">
                <p className="font-display text-[22px] leading-snug lg:text-[30px]">
                  {t("homeWeekLine", { visits: week.visits.toLocaleString(), sales: week.sales.toLocaleString() })}
                  {earned && <span className="text-accent"> {formatMoney(earned.amount, earned.currency, lang)}.</span>}
                </p>
                <span className="mt-2 inline-flex items-center gap-2 text-[14px] text-white/75 group-hover:text-white">
                  <span className="rounded-sm bg-white/10 px-1.5 py-0.5 text-[12px]">{t("anDemo")}</span>
                  {t("seeResults")}
                  <Icon name="chevron" size={16} />
                </span>
              </Link>
            ) : (
              <p className="mt-6 max-w-[520px] text-[17px] text-white/80">{t("homeSub")}</p>
            )}

            <Link href="/sell" className={`${btn.accentSm} mt-8`}>
              <Icon name="camera" size={20} />
              {t("listProduct")}
            </Link>
          </div>

          {latest && (
            <Link href={`/item/${latest.id}`} className="group hidden lg:block">
              <figure>
                {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
                <img src={latest.photo} alt="" className="aspect-[4/3] w-full border-b-4 border-accent object-cover" />
                <figcaption className="mt-3 line-clamp-1 text-[15px] text-white/80 group-hover:text-white">
                  {latest.draft.title[lang]}
                </figcaption>
              </figure>
            </Link>
          )}
        </div>
      </section>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:mt-6 lg:gap-6">
        <Link href="/products" className="flex items-center gap-3 rounded-md border border-line bg-card p-3.5 transition hover:border-deep/30 lg:gap-4 lg:p-6">
          <Icon name="pack" size={26} className="shrink-0 text-deep" />
          <span className="min-w-0">
            <span className="block font-display text-[17px] font-bold leading-tight text-deep lg:text-[22px]">{t("navProducts")}</span>
            <span className="block text-[13px] text-muted lg:text-[14px]">{t("productsCount", { n: listings.length })}</span>
          </span>
        </Link>
        <Link href="/orders" className="flex items-center gap-3 rounded-md border border-line bg-card p-3.5 transition hover:border-deep/30 lg:gap-4 lg:p-6">
          <span className="relative shrink-0">
            <Icon name="bag" size={26} className="text-deep" />
            {toShip > 0 && (
              <span className="absolute -right-2.5 -top-2 grid size-5 place-items-center rounded-full bg-accent text-[11px] font-bold text-deep">{toShip}</span>
            )}
          </span>
          <span className="min-w-0">
            <span className="block font-display text-[17px] font-bold leading-tight text-deep lg:text-[22px]">{t("navOrders")}</span>
            <span className="block text-[13px] text-muted lg:text-[14px]">{toShip > 0 ? t("ordersToShip", { n: toShip }) : t("ordersNone")}</span>
          </span>
        </Link>
      </div>

      {listings.length > 0 && (
        <section className="mt-12 grid gap-8 lg:mt-16 lg:grid-cols-[minmax(0,3fr)_minmax(0,1fr)] lg:gap-12">
          <div>
            <div className="flex items-end justify-between">
              <h2 className="text-[26px] font-bold text-deep lg:text-[30px]">{t("itemsTitle")}</h2>
              <Link href="/products" className="text-[15px] font-semibold text-teal hover:underline">
                {t("navProducts")} →
              </Link>
            </div>
            <span className="mt-3 block h-[2px] w-10 bg-accent" aria-hidden="true" />
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:gap-6">
              {listings.slice(0, 3).map((l) => (
                <ProductCard key={l.id} listing={l} />
              ))}
            </div>
          </div>
          <aside className="self-start border-t-2 border-accent pt-5 lg:mt-[76px]">
            <p className="flex items-center gap-2 text-[14px] font-semibold text-accent-ink">
              <Icon name="bulb" size={18} />
              {t("tipTitle")}
            </p>
            <p className="mt-2 font-voice text-[17px] italic leading-relaxed text-ink">{tip}</p>
          </aside>
        </section>
      )}

      <section className="mt-12 lg:mt-16">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-[26px] font-bold text-deep lg:text-[30px]">{t("channelsTitle")}</h2>
            <span className="mt-3 block h-[2px] w-10 bg-accent" aria-hidden="true" />
            <p className="mt-3 text-[15px] text-muted">{t("channelsSub")}</p>
          </div>
          <Link href="/help" className="hidden shrink-0 text-[15px] font-semibold text-teal hover:underline sm:inline">
            {t("navHelp")} →
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
          {PLATFORMS.map((p) => (
            <ChannelCard key={p.id} id={p.id} onSetup={setSetup} />
          ))}
        </div>
      </section>

      {setup && <SetupSheet id={setup} onClose={() => setSetup(null)} />}
    </main>
  );
}
