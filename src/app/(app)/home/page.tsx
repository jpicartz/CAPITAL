"use client";

import Link from "next/link";
import { useState } from "react";

import { ChannelCard, SetupSheet } from "@/components/Channels";
import { Icon } from "@/components/Icon";
import { ProductCard } from "@/components/Products";
import { Page } from "@/components/ui";
import { useHelpContext } from "@/lib/help";
import { useLang, useT } from "@/lib/i18n";
import { PLATFORMS } from "@/lib/platforms";
import { useAppState } from "@/lib/store";
import type { PlatformId } from "@/lib/types";

function greetingKey(): "goodMorning" | "goodAfternoon" | "goodEvening" {
  const hour = new Date().getHours();
  return hour < 12 ? "goodMorning" : hour < 19 ? "goodAfternoon" : "goodEvening";
}

export default function Home() {
  const t = useT();
  const lang = useLang();
  const profile = useAppState((s) => s.profile);
  const listings = useAppState((s) => s.listings);
  const [setup, setSetup] = useState<PlatformId | null>(null);
  useHelpContext({ screen: "home" });

  const toShip = listings.filter((l) => l.sale && l.platforms[l.sale.platform] === "sold").length;
  const tip = listings[0]?.draft.photo_tip[lang] ?? t("tipDefault");

  return (
    <Page title={t(greetingKey(), { name: profile?.name.split(" ")[0] ?? "" })} sub={t("homeSub")}>
      <div className="rise grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-5">
        <Link
          href="/sell"
          className="group relative col-span-2 flex flex-col justify-between rounded-2xl bg-deep p-5 text-white transition hover:bg-deep/95 lg:col-span-1 lg:min-h-[176px] lg:p-6"
        >
          <Icon name="sparkles" size={20} className="absolute right-5 top-5 text-accent" />
          <span className="grid size-11 place-items-center rounded-full bg-white/10">
            <Icon name="plusCircle" size={26} className="text-accent" />
          </span>
          <span className="mt-4 lg:mt-6">
            <span className="block text-[22px] font-bold">{t("listProduct")}</span>
            <span className="block text-[15px] text-white/80">{t("listProductSub")}</span>
          </span>
        </Link>
        <Link href="/products" className="flex flex-col rounded-2xl border border-line bg-card p-4 transition hover:border-deep/25 hover:shadow-sm lg:min-h-[176px] lg:p-6">
          <Icon name="pack" size={28} className="text-teal" />
          <span className="mt-auto pt-4 lg:pt-6">
            <span className="block text-[18px] font-bold leading-tight text-deep lg:text-[20px]">{t("navProducts")}</span>
            <span className="block text-[14px] text-muted lg:text-[15px]">{t("productsCount", { n: listings.length })}</span>
          </span>
        </Link>
        <Link href="/orders" className="flex flex-col rounded-2xl border border-line bg-card p-4 transition hover:border-deep/25 hover:shadow-sm lg:min-h-[176px] lg:p-6">
          <span className="flex items-start justify-between">
            <Icon name="bag" size={28} className="text-accent" />
            {toShip > 0 && <span className="grid size-7 place-items-center rounded-full bg-accent text-[13px] font-bold text-white">{toShip}</span>}
          </span>
          <span className="mt-auto pt-4 lg:pt-6">
            <span className="block text-[18px] font-bold leading-tight text-deep lg:text-[20px]">{t("navOrders")}</span>
            <span className="block text-[14px] text-muted lg:text-[15px]">{toShip > 0 ? t("ordersToShip", { n: toShip }) : t("ordersNone")}</span>
          </span>
        </Link>
      </div>

      <section className="mt-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-[22px] font-bold text-deep">{t("channelsTitle")}</h2>
            <p className="text-[15px] text-muted">{t("channelsSub")}</p>
          </div>
          <Link href="/help" className="hidden shrink-0 text-[15px] font-semibold text-teal hover:underline sm:inline">
            {t("navHelp")} →
          </Link>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {PLATFORMS.map((p) => (
            <ChannelCard key={p.id} id={p.id} onSetup={setSetup} />
          ))}
        </div>
      </section>

      {listings.length > 0 && (
        <section className="mt-10 grid gap-5 lg:grid-cols-[2fr_1fr]">
          <div>
            <div className="flex items-end justify-between">
              <h2 className="text-[22px] font-bold text-deep">{t("itemsTitle")}</h2>
              <Link href="/products" className="text-[15px] font-semibold text-teal hover:underline">
                {t("navProducts")} →
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {listings.slice(0, 3).map((l) => (
                <ProductCard key={l.id} listing={l} />
              ))}
            </div>
          </div>
          <aside className="self-start rounded-2xl bg-peach/60 p-5 lg:mt-11">
            <p className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-accent-ink">
              <Icon name="bulb" size={18} />
              {t("tipTitle")}
            </p>
            <p className="mt-2 text-[16px] leading-relaxed text-ink">{tip}</p>
          </aside>
        </section>
      )}

      {setup && <SetupSheet id={setup} onClose={() => setSetup(null)} />}
    </Page>
  );
}
