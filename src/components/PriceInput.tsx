"use client";

import { useState } from "react";

import { currencyFor, localCurrency, parsePrice } from "@/lib/answers";
import { convertPrice, loadRates } from "@/lib/fx";
import { useLang, useT } from "@/lib/i18n";
import type { Profile } from "@/lib/types";

import { CurrencySelect, currencyName } from "./CurrencySelect";
import type { FxResult } from "./FxNote";

/**
 * A typed or spoken price plus its currency. The currency follows what was
 * said ("dólares" → USD) until the owner picks one.
 */
export function usePriceEntry(profile: Profile | null) {
  const [text, setTyped] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  // A suggested price (from price research) is a price in a currency; a typed
  // number is just a number until its currency is picked. Only the first is
  // converted when the currency changes.
  const [suggested, setSuggested] = useState(false);
  const [fx, setFx] = useState<FxResult | null>(null);
  const currency = picked ?? currencyFor(text, profile);
  const parsed = parsePrice(text, profile, currency);

  const setText = (value: string) => {
    setTyped(value);
    setSuggested(false);
    setFx(null);
  };

  const applySuggestion = (amount: number, code: string) => {
    setTyped(String(amount));
    setPicked(code);
    setSuggested(true);
    setFx(null);
  };

  const setCurrency = async (code: string) => {
    if (code === currency) return;
    if (fx?.kind === "converted" && code === fx.from.currency) {
      setTyped(String(fx.from.amount));
      setPicked(code);
      setFx(null);
      return;
    }
    setPicked(code);
    if (!suggested || !parsed) return;
    try {
      const rates = await loadRates();
      const converted = convertPrice(parsed.amount, currency, code, rates);
      if (converted == null) throw new Error("no rate");
      setTyped(String(converted));
      setFx({ kind: "converted", from: { amount: parsed.amount, currency }, to: { amount: converted, currency: code }, rates });
    } catch {
      setFx({ kind: "failed" });
    }
  };

  const undo = () => {
    if (fx?.kind !== "converted") return;
    setTyped(String(fx.from.amount));
    setPicked(fx.from.currency);
    setFx(null);
  };

  return { text, setText, currency, setCurrency, parsed, applySuggestion, fx, undo };
}

/** Local currency and US dollars as one-tap choices, with the full list behind "Other currency". */
export function CurrencyChips({
  currency,
  onChange,
  profile,
}: {
  currency: string;
  onChange: (code: string) => void;
  profile: Profile | null;
}) {
  const t = useT();
  const lang = useLang();
  const [other, setOther] = useState(false);
  const local = localCurrency(profile);

  return (
    <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label={t("fieldCurrency")}>
      {Array.from(new Set([local, "USD"])).map((code) => (
        <button
          key={code}
          type="button"
          role="radio"
          aria-checked={currency === code}
          onClick={() => {
            onChange(code);
            setOther(false);
          }}
          className={`rounded-full border px-4 py-2 text-[15px] font-semibold transition ${currency === code ? "border-deep bg-deep text-white" : "border-line bg-card text-ink"}`}
        >
          {code === "USD" ? t("dollars") : currencyName(code, lang)}
        </button>
      ))}
      {other || (currency !== local && currency !== "USD") ? (
        <CurrencySelect value={currency} onChange={onChange} profile={profile} className="py-2 text-[15px]" />
      ) : (
        <button type="button" className="px-2 text-[14px] font-semibold text-teal" onClick={() => setOther(true)}>
          {t("otherCurrency")}
        </button>
      )}
    </div>
  );
}
