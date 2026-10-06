"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { Icon, type IconName } from "@/components/Icon";
import { AskLink, Card, CopyButton, ListenButton, PlatformMark, Screen, StepDots, TopBar, btn } from "@/components/ui";
import { ensureShipGuide } from "@/lib/actions";
import { AiError, demoGuide, errorReason } from "@/lib/ai";
import { demoRates } from "@/lib/demo";
import { useHelpContext } from "@/lib/help";
import { useLang, useT } from "@/lib/i18n";
import { articleById } from "@/lib/knowledge";
import { isDelivery } from "@/lib/platforms";
import type { ShipGuide, StepKind } from "@/lib/schema";
import { updateListing, useAppState } from "@/lib/store";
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
    <Screen>
      <TopBar back={`/item/${listing.id}`} />
      <section className="rise mt-3 flex items-center gap-3">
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
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-accent text-white">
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
          <Card>
            <p className="text-[15px] font-bold text-ink">{t("labelPick")}</p>
            <p className="text-[12px] text-muted">{t("labelDemo")}</p>
            <div className="mt-3 flex flex-col gap-2">
              {demoRates(sale).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRate(r.id)}
                  className={`flex items-center justify-between rounded-2xl border-2 px-3.5 py-3 text-left ${rate === r.id ? "border-teal bg-teal/8" : "border-line"}`}
                >
                  <span>
                    <span className="block text-[15px] font-bold text-ink">{r.name[lang]}</span>
                    <span className="block text-[13px] text-muted">{r.days[lang]}</span>
                  </span>
                  <span className="text-[15px] font-bold text-ink">{r.price}</span>
                </button>
              ))}
            </div>
            <button type="button" className={`${btn.primary} mt-3`} disabled={!rate || labelBought} onClick={() => setLabelBought(true)}>
              <Icon name={labelBought ? "check" : "label"} size={20} />
              {labelBought ? t("labelBought") : t("buyLabel")}
            </button>
          </Card>
        )}

        {step.kind === "message" && (
          <Card className="bg-teal/8">
            <p className="text-[13px] font-bold uppercase tracking-wide text-teal">{t("messageBuyer")}</p>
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
                {t("source")}: {article.title}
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
