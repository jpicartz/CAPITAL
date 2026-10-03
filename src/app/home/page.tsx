"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { Icon } from "@/components/Icon";
import { Card, PlatformMark, Screen, TopBar } from "@/components/ui";
import { useLang, useT } from "@/lib/i18n";
import { PLATFORMS, formatPrice } from "@/lib/platforms";
import { useAppState, useHydrated } from "@/lib/store";
import { PLATFORM_IDS, type Listing } from "@/lib/types";

function StatusChip({ listing }: { listing: Listing }) {
  const t = useT();
  const statuses = PLATFORM_IDS.map((p) => listing.platforms[p]).filter(Boolean);
  const top = statuses.includes("sold")
    ? "sold"
    : statuses.includes("shipped")
      ? "shipped"
      : statuses.includes("listed")
        ? "listed"
        : "guided";
  const tone = {
    sold: "bg-accent text-white",
    shipped: "bg-ok/15 text-ok",
    listed: "bg-teal/15 text-teal",
    guided: "bg-sand text-ink",
  }[top];
  return <span className={`rounded-full px-2.5 py-1 text-[12px] font-bold ${tone}`}>{t(`status_${top}`)}</span>;
}

export default function Home() {
  const router = useRouter();
  const t = useT();
  const lang = useLang();
  const hydrated = useHydrated();
  const profile = useAppState((s) => s.profile);
  const listings = useAppState((s) => s.listings);

  useEffect(() => {
    if (hydrated && !profile) router.replace("/");
  }, [hydrated, profile, router]);

  if (!profile) return null;

  const tip = listings[0]?.draft.photo_tip[lang] ?? t("tipDefault");

  return (
    <Screen>
      <TopBar />

      <section className="rise mt-3">
        <p className="text-[15px] font-semibold text-muted">{profile.businessName}</p>
        <h1 className="font-display text-[34px] font-semibold leading-tight text-deep">
          {t("hello", { name: profile.name.split(" ")[0] })}
        </h1>
      </section>

      <Link
        href="/sell"
        className="rise mt-5 flex items-center gap-4 rounded-3xl bg-accent p-5 text-white shadow-[0_3px_0_var(--accent-ink)] transition active:translate-y-0.5 active:shadow-none"
      >
        <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-white/20">
          <Icon name="camera" size={32} />
        </span>
        <span>
          <span className="block font-display text-[26px] font-semibold leading-tight">{t("sellCta")}</span>
          <span className="block text-[15px] text-white/90">{t("sellCtaSub")}</span>
        </span>
      </Link>

      <section className="mt-8">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-display text-[22px] font-semibold text-deep">{t("storesTitle")}</h2>
          <span className="text-[13px] text-muted">{t("storesSub")}</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {PLATFORMS.map((p) => (
            <Link
              key={p.id}
              href={`/sell?platform=${p.id}`}
              className="flex flex-col gap-2 rounded-2xl border border-line bg-card p-3 transition active:scale-[0.98]"
            >
              <div className="flex items-center gap-2.5">
                <PlatformMark id={p.id} size={36} />
                <span className="text-[15px] font-bold leading-tight text-ink">{p.name}</span>
              </div>
              <span className="text-[13px] leading-snug text-muted">{p.blurb[lang]}</span>
              <span
                className={`mt-auto inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${p.mode === "connected" ? "bg-ok/12 text-ok" : "bg-sand text-ink"}`}
              >
                {p.mode === "connected" && <Icon name="check" size={12} strokeWidth={3} />}
                {p.mode === "connected" ? t("connected") : t("guidedSetup")}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 font-display text-[22px] font-semibold text-deep">{t("itemsTitle")}</h2>
        {listings.length === 0 ? (
          <Card className="text-[15px] leading-relaxed text-muted">{t("itemsEmpty")}</Card>
        ) : (
          <div className="flex flex-col gap-2.5">
            {listings.map((l) => (
              <Link
                key={l.id}
                href={`/item/${l.id}`}
                className="flex items-center gap-3 rounded-2xl border border-line bg-card p-2.5 pr-3 transition active:scale-[0.99]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
                <img src={l.photo} alt="" className="size-16 shrink-0 rounded-xl object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] font-bold text-ink">{l.draft.title[lang]}</span>
                  <span className="block text-[14px] text-muted">{formatPrice(l.draft, lang) ?? t("priceMissing")}</span>
                </span>
                <StatusChip listing={l} />
              </Link>
            ))}
          </div>
        )}
      </section>

      <Card className="mt-8 flex gap-3 bg-peach/60">
        <Icon name="bulb" size={22} className="mt-0.5 shrink-0 text-accent-ink" />
        <div>
          <p className="text-[13px] font-bold uppercase tracking-wide text-accent-ink">{t("tipTitle")}</p>
          <p className="mt-1 text-[15px] leading-relaxed text-ink">{tip}</p>
        </div>
      </Card>
    </Screen>
  );
}
