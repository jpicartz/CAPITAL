"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Stat, StoreBars, VisitsChart, salesText, visitsText } from "@/components/Charts";
import { Icon } from "@/components/Icon";
import { Card, Page, btn } from "@/components/ui";
import { readResults, type InsightInput } from "@/lib/ai";
import { change, computeAnalytics, type Analytics } from "@/lib/analytics";
import { useHelpContext } from "@/lib/help";
import { lowerFirst, useLang, useT } from "@/lib/i18n";
import { formatMoney, platformMeta } from "@/lib/platforms";
import { useAppState, useHydrated } from "@/lib/store";
import { PLATFORM_IDS } from "@/lib/types";

const RANGES = [7, 30] as const;

/**
 * Resultados: visits, sales and earnings, by day, store and product.
 * The figures are demo data and the screen says so (see lib/analytics.ts).
 */
export default function AnalyticsPage() {
  const t = useT();
  const lang = useLang();
  const hydrated = useHydrated();
  const listings = useAppState((s) => s.listings);
  const [range, setRange] = useState<(typeof RANGES)[number]>(7);
  // One clock reading per visit to the screen, so the figures hold still while it is open.
  const [now] = useState(() => Date.now());
  useHelpContext({ screen: "analytics" });

  const data = computeAnalytics(listings, range, now);
  const empty = data.byProduct.length === 0;

  const picker = (
    <div className="flex shrink-0 rounded-full border border-line bg-card p-0.5 text-[13px] font-bold" role="radiogroup" aria-label={t("navAnalytics")}>
      {RANGES.map((r) => (
        <button
          key={r}
          type="button"
          role="radio"
          aria-checked={range === r}
          onClick={() => setRange(r)}
          className={`rounded-full px-3.5 py-2 transition ${range === r ? "bg-deep text-cream" : "text-muted"}`}
        >
          {t(r === 7 ? "range7" : "range30")}
        </button>
      ))}
    </div>
  );

  if (!hydrated) return <Page title={t("navAnalytics")} sub={t("anSub")}>{null}</Page>;

  if (empty) {
    return (
      <Page title={t("navAnalytics")} sub={t("anSub")}>
        <div className="rise flex flex-col items-center rounded-3xl border border-dashed border-line bg-card px-6 py-14 text-center">
          <span className="grid size-16 place-items-center rounded-2xl bg-peach text-accent-ink">
            <Icon name="chart" size={30} />
          </span>
          <h2 className="mt-5 text-[22px] font-bold text-deep">{t("anEmptyTitle")}</h2>
          <p className="mt-2 max-w-[380px] text-[16px] leading-relaxed text-muted">{t("anEmptySub")}</p>
          <Link href="/sell" className={`${btn.accentSm} mt-6`}>
            <Icon name="plus" size={20} />
            {t("listProduct")}
          </Link>
        </div>
      </Page>
    );
  }

  const earned = data.revenue[0];
  const versus = t("anVsPrev", { n: range });

  return (
    <Page title={t("navAnalytics")} sub={t("anSub")} action={picker}>
      <p className="rise flex items-start gap-2 rounded-2xl bg-peach/60 px-3.5 py-2.5 text-[13px] leading-relaxed text-ink">
        <Icon name="shield" size={16} className="mt-0.5 shrink-0 text-accent-ink" />
        <span>
          <strong className="font-bold text-accent-ink">{t("anDemo")}.</strong> {t("anDemoNote")}
        </span>
      </p>

      <div className="rise mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t("kVisits")} value={data.visits.toLocaleString()} delta={change(data.visits, data.previous?.visits)} note={t("anNew")} />
        <Stat label={t("kSales")} value={data.sales.toLocaleString()} delta={change(data.sales, data.previous?.sales)} note={t("anNew")} />
        <Stat
          label={t("kEarned")}
          value={earned ? formatMoney(earned.amount, earned.currency, lang) : "—"}
          extra={
            data.revenue.length > 1 ? (
              <p className="text-[13px] font-semibold text-muted">
                {data.revenue
                  .slice(1)
                  .map((m) => `+ ${formatMoney(m.amount, m.currency, lang)}`)
                  .join(" ")}
              </p>
            ) : undefined
          }
        />
        <Stat label={t("kConversion")} value={data.conversion == null ? "—" : data.conversion.toFixed(1)} />
      </div>
      {data.previous && <p className="mt-2 text-[12px] text-muted">% {versus}</p>}

      <Insight data={data} />

      <div className="mt-4 grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Card>
          <h2 className="font-sans text-[13px] font-bold uppercase tracking-wide text-muted">{t("anVisitsPerDay")}</h2>
          <div className="mt-2">
            <VisitsChart key={range} days={data.days} />
          </div>
        </Card>
        <Card>
          <h2 className="font-sans mb-3 text-[13px] font-bold uppercase tracking-wide text-muted">
            {t("anByStore")} · {lowerFirst(t("kVisits"))}
          </h2>
          <StoreBars stores={data.byStore} />
        </Card>
      </div>

      <Card flush className="mt-4">
        <h2 className="font-sans px-4 pt-4 text-[13px] font-bold uppercase tracking-wide text-muted">{t("anProducts")}</h2>
        <ul className="mt-1 divide-y divide-line">
          {data.byProduct.map((p) => (
            <li key={p.listing.id}>
              <Link href={`/item/${p.listing.id}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-cream/70">
                {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
                <img src={p.listing.photo} alt="" className="size-12 shrink-0 rounded-xl object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold text-ink">{p.listing.draft.title[lang]}</span>
                  <span className="block text-[13px] text-muted">
                    {visitsText(t, p.visits)} · {salesText(t, p.sales)}
                  </span>
                </span>
                <span className="shrink-0 text-[15px] font-bold tabular-nums text-deep">
                  {p.revenue > 0 && p.currency ? formatMoney(p.revenue, p.currency, lang) : "—"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </Page>
  );
}

/**
 * One note about the period. It starts as a plain sentence worked out here
 * from the numbers, and is replaced by the AI's note when that arrives. If the
 * AI can't answer, the plain sentence stays: it is true either way.
 */
function Insight({ data }: { data: Analytics }) {
  const t = useT();
  const lang = useLang();
  const best = data.byStore[0];
  const top = data.byProduct[0];
  const input: InsightInput = {
    range: data.range,
    visits: data.visits,
    sales: data.sales,
    previous: data.previous,
    stores: data.byStore.map((s) => ({ name: platformMeta(s.platform).name, visits: s.visits, sales: s.sales })),
    products: data.byProduct.slice(0, 6).map((p) => ({
      name: p.listing.draft.item_name.en,
      visits: p.visits,
      sales: p.sales,
      stores: PLATFORM_IDS.filter((id) => p.listing.platforms[id]).map((id) => platformMeta(id).name),
    })),
  };
  const key = JSON.stringify(input);
  const [note, setNote] = useState<{ key: string; text: { es: string; en: string } } | null>(null);

  useEffect(() => {
    let live = true;
    readResults(JSON.parse(key) as InsightInput)
      .then((text) => live && setNote({ key, text }))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [key]);

  const fromAI = note?.key === key;
  const plain = `${t("anBestStore", { store: platformMeta(best.platform).name, n: best.visits.toLocaleString() })} ${t("anBestProduct", { item: lowerFirst(top.listing.draft.item_name[lang]) })}`;

  return (
    <div className="rise mt-4 rounded-2xl bg-deep p-4 text-cream">
      <p className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-teal-soft">
        <Icon name={fromAI ? "sparkles" : "bulb"} size={17} className="text-accent" />
        {t("anInsight")}
      </p>
      <p className="mt-1.5 text-[16px] leading-relaxed">{fromAI ? note.text[lang] : plain}</p>
      {fromAI && <p className="mt-2 text-[12px] text-teal-soft">{t("anInsightAI")}</p>}
    </div>
  );
}
