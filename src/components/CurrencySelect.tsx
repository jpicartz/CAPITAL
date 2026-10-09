"use client";

import { localCurrency } from "@/lib/answers";
import { useLang, useT } from "@/lib/i18n";
import type { Profile } from "@/lib/types";

const OTHERS = ["UYU", "USD", "ARS", "MXN", "BRL", "CLP", "COP", "PEN", "EUR"];

/** "UYU" -> "Peso uruguayo (UYU)" in the UI language; just the code if the browser can't name it. */
export function currencyName(code: string, lang: string): string {
  try {
    const name = new Intl.DisplayNames([lang], { type: "currency" }).of(code);
    if (name && name !== code) return `${name.charAt(0).toUpperCase()}${name.slice(1)} (${code})`;
  } catch {
    // Older browsers: fall through to the code.
  }
  return code;
}

/**
 * Currency picker. The owner's local currency and US dollars come first,
 * since those are the two choices nearly every owner makes. With `allowAuto`
 * an empty value means "by location".
 */
export function CurrencySelect({
  value,
  onChange,
  profile,
  allowAuto = false,
  className = "",
}: {
  value: string;
  onChange: (code: string) => void;
  profile: Profile | null;
  allowAuto?: boolean;
  className?: string;
}) {
  const t = useT();
  const lang = useLang();
  const codes = Array.from(new Set([localCurrency(profile), "USD", ...(value ? [value] : []), ...OTHERS]));
  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames([lang], { type: "currency" });
  } catch {
    names = null;
  }
  const label = (code: string) => {
    const name = names?.of(code);
    return name && name !== code ? `${code} · ${name}` : code;
  };

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={t("fieldCurrency")}
      className={`rounded-2xl border border-line bg-card px-3 py-3.5 text-[16px] outline-none transition focus:border-teal ${className}`}
    >
      {allowAuto && <option value="">{t("currencyAuto", { code: localCurrency(profile) })}</option>}
      {codes.map((code) => (
        <option key={code} value={code}>
          {label(code)}
        </option>
      ))}
    </select>
  );
}
