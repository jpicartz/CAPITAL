"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { Icon, type IconName } from "@/components/Icon";
import { AskLink, Card, CopyButton, ListenButton, PlatformMark, Screen, StepDots, TopBar, btn } from "@/components/ui";
import { ensureShipGuide } from "@/lib/actions";
import { AiError, demoGuide, errorReason } from "@/lib/ai";
import { useHelpContext } from "@/lib/help";
import { useLang, useT } from "@/lib/i18n";
import { articleById, articleTitle } from "@/lib/knowledge";
import { formatMoney, isDelivery } from "@/lib/platforms";
import { TYPICAL_KG, WEIGHT_CHOICES, quoteShipping, readPlace } from "@/lib/shipping";
import type { ShipGuide, StepKind } from "@/lib/schema";
import { getState, updateListing, useAppState } from "@/lib/store";
import type { Lang, Listing } from "@/lib/types";

const STEP_ICON: Record<StepKind, IconName> = {
  pack: "pack",
  measure: "measure",
  label: "label",
  dropoff: "truck",
  message: "message",
  confirm: "checkCircle",
};

export default function ShipPage() {
  const { id } = useParams<{ id: string }>();
  const lang = useLang();
  const t = useT();
  const listing = useAppState((s) => s.listings.find((l) => l.id === id));

  useEffect(() => {
    void ensureShipGuide(id);
  }, [id, listing?.sale]);

  if (!listing?.sale) {
    return (
      <Screen>
        <TopBar back={`/item/${id}`} />
      </Screen>
    );
  }

  const sale = listing.sale;
  const shipped = listing.platforms[sale.platform] === "shipped";

  return (
    <Screen wide>
      <TopBar back={`/item/${listing.id}`} />
      <div className="flex flex-1 flex-col lg:mt-4 lg:grid lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:items-start lg:gap-14">
      {/* On a laptop, the order stays in view beside the steps. */}
      <aside className="hidden lg:sticky lg:top-8 lg:block">
        {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
        <img src={listing.photo} alt="" className="aspect-[4/3] w-full border-b-4 border-accent object-cover" />
        <p className="mt-4 text-[22px] font-extrabold tracking-tight leading-snug text-deep">{listing.draft.title[lang]}</p>
        <p className="mt-2 text-[15px] text-muted">
          {sale.buyerName} · {sale.buyerCity}, {sale.buyerCountry}
        </p>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
      <section className="rise mt-3 flex items-center gap-3 lg:mt-0">
        <PlatformMark id={sale.platform} size={44} />
        <div className="min-w-0">
          <h1 className="text-[26px] font-bold tracking-tight leading-tight text-deep">{t(isDelivery(sale.platform) ? "prepTitle" : "shipTitle")}</h1>
          <p className="text-[14px] leading-snug text-muted">
            {t("shipFor", { order: sale.orderNumber, buyer: sale.buyerName, city: sale.buyerCity })}
          </p>
        </div>
      </section>

      {shipped ? (
        <Shipped />
      ) : !isDelivery(sale.platform) && !listing.shipFrom ? (
        <ShipFrom listing={listing} />
      ) : listing.shipGuide ? (
        <Wizard listing={listing} guide={listing.shipGuide} />
      ) : listing.shipGuideError ? (
        <GuideFailed listing={listing} />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 py-16 text-center">
          <span className="size-10 animate-spin rounded-full border-4 border-teal border-t-transparent" />
          <p className="text-[17px] font-semibold text-deep">{t("preparing")}</p>
        </div>
      )}
      </div>
      </div>
    </Screen>
  );
}

function Wizard({ listing, guide }: { listing: Listing; guide: ShipGuide }) {
  const t = useT();
  const lang = useLang();
  const sale = listing.sale!;
  const index = Math.min(listing.shipStep ?? 0, guide.steps.length - 1);
  const step = guide.steps[index];
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [rate, setRate] = useState<string | null>(null);
  const [labelBought, setLabelBought] = useState(false);
  const buyerLang: Lang = sale.buyerCountry === "USA" ? "en" : "es";
  const isLast = index === guide.steps.length - 1;

  const go = (next: number) => {
    updateListing(listing.id, (l) => ({ ...l, shipStep: next }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const markShipped = () =>
    updateListing(listing.id, (l) => ({ ...l, platforms: { ...l.platforms, [sale.platform]: "shipped" } }));

  const spoken = [step.title[lang], step.detail[lang], ...step.checklist.map((c) => c[lang])].join(". ");
  useHelpContext({ screen: "ship", platform: sale.platform, item: listing.draft.item_name[lang], step: step.title[lang] });

  return (
    <section className="flex flex-1 flex-col">
      <div className="mt-5 flex items-center justify-between">
        <span className="text-[14px] font-semibold text-muted">{t("stepOf", { n: index + 1, total: guide.steps.length })}</span>
        {/* Presenter-only cue that the saved guide was used. */}
        {listing.shipGuideSource === "backup" && <span className="size-1.5 rounded-full bg-muted/50" />}
      </div>
      <div className="mt-2">
        <StepDots total={guide.steps.length} current={index} />
      </div>

      <div key={index} className="rise mt-5 flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-accent text-deep">
            <Icon name={STEP_ICON[step.kind as StepKind] ?? "pack"} size={28} />
          </span>
          <h2 className="text-[26px] font-bold tracking-tight leading-tight text-deep">{step.title[lang]}</h2>
        </div>
        <p className="text-[17px] leading-relaxed text-ink">{step.detail[lang]}</p>

        <ul className="flex flex-col gap-2">
          {step.checklist.map((item, i) => {
            const key = `${index}-${i}`;
            const on = checked[key];
            return (
              <li key={key}>
                <button
                  type="button"
                  onClick={() => setChecked((c) => ({ ...c, [key]: !on }))}
                  className="flex w-full items-start gap-3 rounded-2xl border border-line bg-card p-3.5 text-left"
                >
                  <span
                    className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-md border-2 ${on ? "border-ok bg-ok text-white" : "border-line"}`}
                  >
                    {on && <Icon name="check" size={14} strokeWidth={3} />}
                  </span>
                  <span className={`text-[16px] leading-snug ${on ? "text-muted line-through" : "text-ink"}`}>{item[lang]}</span>
                </button>
              </li>
            );
          })}
        </ul>

        {step.kind === "label" && !isDelivery(sale.platform) && (
          <Rates listing={listing} picked={rate} onPick={setRate} bought={labelBought} onBuy={() => setLabelBought(true)} />
        )}

        {step.kind === "message" && (
          <Card className="bg-teal/8">
            <p className="text-[13px] font-bold uppercase tracking-wide text-teal">{t("messageBuyer")}</p>
            {/* Written in the buyer's language on purpose; say so, so it doesn't look like a slip. */}
            <p className="text-[12px] text-muted">{t("buyerLangNote", { lang: t(buyerLang === "es" ? "langEs" : "langEn") })}</p>
            <p className="mt-2 text-[16px] leading-relaxed text-ink">{guide.buyer_message[buyerLang]}</p>
            <div className="mt-3 flex justify-end">
              <CopyButton value={guide.buyer_message[buyerLang]} />
            </div>
          </Card>
        )}

        {step.kind === "confirm" && (
          <Card className="flex gap-3 bg-peach/60">
            <Icon name="shield" size={22} className="mt-0.5 shrink-0 text-accent-ink" />
            <div>
              <p className="text-[13px] font-bold uppercase tracking-wide text-accent-ink">{t("safety")}</p>
              <p className="mt-1 text-[15px] leading-relaxed text-ink">{guide.safety_tip[lang]}</p>
            </div>
          </Card>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <ListenButton text={spoken} lang={lang} />
          <AskLink question={t("explainStep", { step: step.title[lang] })} />
          {step.source_ids.map((sid) => {
            const article = articleById(sid);
            return article ? (
              <a
                key={sid}
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-cream px-3 py-2 text-[12px] font-semibold text-teal"
              >
                <Icon name="globe" size={14} />
                {t("source")}: {articleTitle(article, lang)}
              </a>
            ) : null;
          })}
        </div>
      </div>

      <div className="sticky bottom-0 -mx-4 mt-auto flex gap-3 bg-gradient-to-t from-cream via-cream to-cream/0 px-4 pb-2 pt-6">
        {index > 0 && (
          <button type="button" className={`${btn.ghost} flex-1`} onClick={() => go(index - 1)}>
            {t("back")}
          </button>
        )}
        {isLast ? (
          <button type="button" className={`${btn.accent} flex-[2]`} onClick={markShipped}>
            <Icon name="truck" size={22} />
            {t("markShipped")}
          </button>
        ) : (
          <button type="button" className={`${btn.primary} flex-[2]`} onClick={() => go(index + 1)}>
            {t("next")}
          </button>
        )}
      </div>
    </section>
  );
}

const destination = (listing: Listing) => `${listing.sale!.buyerCity}, ${listing.sale!.buyerCountry}`;

/**
 * Before the steps: where it ships from and roughly what the box weighs, so
 * the prices are for this route and not a guess. Starts from the business's
 * own location; most owners just confirm.
 */
function ShipFrom({ listing }: { listing: Listing }) {
  const t = useT();
  const lang = useLang();
  const profile = useAppState((s) => s.profile);
  const sale = listing.sale!;
  const [place, setPlace] = useState(profile?.location ?? "");
  const [kg, setKg] = useState(TYPICAL_KG[listing.productType ?? "other"] ?? 2);
  const quote = place.trim().length > 2 ? quoteShipping(readPlace(place), readPlace(destination(listing)), kg) : null;
  const cheapest = quote?.options.reduce((a, b) => (b.price < a.price ? b : a));

  const start = () => {
    const home = readPlace(getState().profile?.location ?? "").country;
    const moved = readPlace(place).country !== home;
    updateListing(listing.id, (l) => ({
      ...l,
      shipFrom: { place: place.trim(), kg },
      // The steps were written for the business's own country. Shipping from
      // somewhere else changes them (carriers, labels), so write them again.
      ...(moved ? { shipGuide: undefined, shipGuidePrefetch: undefined, shipGuideError: undefined, shipStep: 0 } : {}),
    }));
    if (moved) void ensureShipGuide(listing.id);
  };

  return (
    <section className="rise mt-6 flex flex-1 flex-col gap-5">
      <div>
        <h2 className="text-[26px] font-bold leading-tight tracking-tight text-deep">{t("shipFromTitle")}</h2>
        <p className="mt-1 text-[15px] text-muted">{t("shipFromSub")}</p>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-[14px] font-semibold text-ink">{t("shipFromLabel")}</span>
        <input
          value={place}
          onChange={(e) => setPlace(e.target.value)}
          placeholder="Montevideo, Uruguay"
          className="w-full rounded-2xl border border-line bg-card px-4 py-3.5 text-[17px] outline-none focus:border-teal"
        />
      </label>

      <div className="flex items-center gap-3 rounded-2xl bg-cream px-4 py-3">
        <Icon name="truck" size={20} className="shrink-0 text-teal" />
        <p className="text-[15px] text-ink">
          <span className="text-muted">{t("shipTo")}: </span>
          <span className="font-semibold">
            {sale.buyerName}, {sale.buyerCity}, {sale.buyerCountry}
          </span>
        </p>
      </div>

      <div>
        <p className="text-[14px] font-semibold text-ink">{t("shipWeight")}</p>
        <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label={t("shipWeight")}>
          {WEIGHT_CHOICES.map((w) => (
            <button
              key={w}
              type="button"
              role="radio"
              aria-checked={kg === w}
              onClick={() => setKg(w)}
              className={`rounded-full border px-4 py-2.5 text-[15px] font-semibold transition ${kg === w ? "border-deep bg-deep text-white" : "border-line bg-card text-ink"}`}
            >
              {t("upToKg", { n: w.toLocaleString(lang === "es" ? "es-UY" : "en-US") })}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[13px] text-muted">{t("shipWeightHint")}</p>
      </div>

      {place.trim().length > 2 && (
        <p className={`rounded-2xl px-4 py-3 text-[15px] ${cheapest ? "bg-teal/10 font-semibold text-deep" : "bg-peach/60 text-ink"}`} aria-live="polite">
          {cheapest
            ? t("shipCheapest", { price: formatMoney(cheapest.price, cheapest.currency, lang), carrier: cheapest.carrier })
            : t("shipNoRates")}
        </p>
      )}

      <div className="sticky bottom-0 -mx-4 mt-auto bg-gradient-to-t from-cream via-cream to-cream/0 px-4 pb-2 pt-6">
        <button type="button" className={btn.primary} disabled={place.trim().length < 3} onClick={start}>
          {t("shipStart")}
        </button>
      </div>
    </section>
  );
}

/** The label step: what each carrier charges for this route and weight, with its source. */
function Rates({
  listing,
  picked,
  onPick,
  bought,
  onBuy,
}: {
  listing: Listing;
  picked: string | null;
  onPick: (id: string) => void;
  bought: boolean;
  onBuy: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const from = listing.shipFrom ?? { place: getState().profile?.location ?? "", kg: 2 };
  const quote = quoteShipping(readPlace(from.place), readPlace(destination(listing)), from.kg);
  const sources = Array.from(new Map((quote?.options ?? []).map((o) => [o.source.name, o.source])).values());
  const kg = from.kg.toLocaleString(lang === "es" ? "es-UY" : "en-US");

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[15px] font-bold text-ink">{t("ratesTitle")}</p>
          <p className="text-[13px] text-muted">
            {from.place.split(",")[0]} → {listing.sale!.buyerCity.split(",")[0]} · {t("upToKg", { n: kg }).toLowerCase()}
          </p>
        </div>
        <button
          type="button"
          className="shrink-0 text-[14px] font-semibold text-teal"
          onClick={() => updateListing(listing.id, (l) => ({ ...l, shipFrom: undefined }))}
        >
          {t("change")}
        </button>
      </div>

      {quote ? (
        <>
          <div className="mt-3 flex flex-col gap-2" role="radiogroup" aria-label={t("labelPick")}>
            {quote.options.map((r) => (
              <button
                key={r.id}
                type="button"
                role="radio"
                aria-checked={picked === r.id}
                onClick={() => onPick(r.id)}
                className={`flex items-center justify-between gap-3 rounded-2xl border-2 px-3.5 py-3 text-left ${picked === r.id ? "border-teal bg-teal/8" : "border-line"}`}
              >
                <span className="min-w-0">
                  <span className="block text-[15px] font-bold text-ink">{r.carrier}</span>
                  <span className="block text-[13px] text-ink">{r.service[lang]}</span>
                  {r.days && <span className="block text-[13px] text-muted">{r.days[lang]}</span>}
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-[16px] font-bold tabular-nums text-deep">{formatMoney(r.price, r.currency, lang)}</span>
                  {r.approximate && <span className="block text-[12px] text-muted">{t("approx")}</span>}
                </span>
              </button>
            ))}
          </div>
          {quote.tip && <p className="mt-3 text-[13px] leading-relaxed text-ink">{quote.tip[lang]}</p>}
          <ul className="mt-3 flex flex-col gap-1">
            {sources.map((src) => (
              <li key={src.name}>
                <a href={src.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-1 text-[12px] text-teal hover:underline">
                  <Icon name="external" size={13} className="mt-0.5 shrink-0" />
                  <span>
                    {t("source")}: {src.name}. {src.note[lang]}
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[12px] text-muted">{t("ratesNote")}</p>
          <button type="button" className={`${btn.primary} mt-3`} disabled={!picked || bought} onClick={onBuy}>
            <Icon name={bought ? "check" : "label"} size={20} />
            {bought ? t("labelBought") : t("buyLabel")}
          </button>
        </>
      ) : (
        <p className="mt-3 rounded-2xl bg-peach/60 px-3.5 py-3 text-[14px] text-ink">{t("shipNoRates")}</p>
      )}
    </Card>
  );
}

function GuideFailed({ listing }: { listing: Listing }) {
  const t = useT();
  const lang = useLang();
  const { status, message } = listing.shipGuideError!;
  return (
    <section className="rise flex flex-1 flex-col justify-center gap-4 py-10">
      <h2 className="text-[26px] font-bold tracking-tight leading-tight text-deep">{t("guideFailTitle")}</h2>
      <p className="text-[17px] leading-relaxed text-ink">{errorReason(new AiError(status, message), lang)}</p>
      <button type="button" className={`${btn.primary} mt-2`} onClick={() => void ensureShipGuide(listing.id)}>
        {t("retry")}
      </button>
      <button
        type="button"
        className={`${btn.quiet} justify-center py-2`}
        onClick={() =>
          updateListing(listing.id, (l) => ({ ...l, shipGuide: demoGuide(), shipGuideSource: "backup", shipGuideError: undefined }))
        }
      >
        {t("useDemoGuide")}
      </button>
    </section>
  );
}

function Shipped() {
  const t = useT();
  return (
    <section className="rise flex flex-1 flex-col items-center justify-center gap-4 py-12 text-center">
      <span className="grid size-24 place-items-center rounded-full bg-ok text-white">
        <Icon name="truck" size={48} />
      </span>
      <h2 className="text-[32px] font-bold tracking-tight text-deep">{t("shippedTitle")}</h2>
      <p className="max-w-[280px] text-[17px] leading-relaxed text-muted">{t("shippedSub")}</p>
      <Link href="/home" className={`${btn.primary} mt-4`}>
        {t("backHome")}
      </Link>
    </section>
  );
}
