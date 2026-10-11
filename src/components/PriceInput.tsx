"use client";

import { useState } from "react";

import { currencyFor, localCurrency, parsePrice } from "@/lib/answers";
import { useLang, useT } from "@/lib/i18n";
import type { Profile } from "@/lib/types";

import { CurrencySelect, currencyName } from "./CurrencySelect";

/**
 * A typed or spoken price plus its currency. The currency follows what was
 * said ("dólares" → USD) until the owner picks one.
 */
export function usePriceEntry(profile: Profile | null) {
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const currency = picked ?? currencyFor(text, profile);
  return { text, setText, currency, setCurrency: setPicked, parsed: parsePrice(text, profile, currency) };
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
