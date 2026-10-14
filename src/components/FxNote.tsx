"use client";

import { useT, useLang } from "@/lib/i18n";
import { formatMoney } from "@/lib/platforms";
import { rateLabel, ratesDate, type Rates } from "@/lib/fx";

import { Icon } from "./Icon";

/** What happened to the price when its currency changed. */
export type FxResult =
  | { kind: "converted"; from: { amount: number; currency: string }; to: { amount: number; currency: string }; rates: Rates }
  | { kind: "failed" };

/** Says a price was converted (from what, to what, at which rate and date) with an undo; or that it couldn't be. */
export function FxNote({ result, onUndo }: { result: FxResult; onUndo?: () => void }) {
  const t = useT();
  const lang = useLang();
  if (result.kind === "failed") {
    return (
      <p className="mt-2 flex items-start gap-1.5 rounded-md bg-peach px-3 py-2 text-[13px] leading-relaxed text-accent-ink" role="status">
        <Icon name="shield" size={15} className="mt-0.5 shrink-0" />
        {t("fxFailed")}
      </p>
    );
  }
  const { from, to, rates } = result;
  return (
    <div className="mt-2 rounded-md bg-active px-3 py-2.5 text-[13px] leading-relaxed text-ink" role="status">
      <p>
        {t("fxConverted", {
          from: formatMoney(from.amount, from.currency, lang),
          to: formatMoney(to.amount, to.currency, lang),
          rate: rateLabel(from.currency, to.currency, rates, lang),
        })}
      </p>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
        <a href={rates.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-[12px] text-muted hover:underline">
          {t("fxSource", { source: rates.source, date: ratesDate(rates, lang) })}
        </a>
        {onUndo && (
          <button type="button" className="text-[13px] font-semibold text-teal" onClick={onUndo}>
            {t("undo")}
          </button>
        )}
      </div>
    </div>
  );
}
