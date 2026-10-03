import type { ListingDraft, MissingField } from "./schema";
import type { Lang, Profile } from "./types";

/*
  Filling in what the AI asked for, from the owner's spoken or typed answer.
  Done on the phone, not with another AI call: it's instant on stage, and the
  owner's own words go straight into the listing.
*/

const CURRENCY_BY_COUNTRY: [RegExp, string][] = [
  [/uruguay/i, "UYU"],
  [/argentina/i, "ARS"],
  [/m[eé]xico/i, "MXN"],
  [/colombia/i, "COP"],
  [/chile/i, "CLP"],
  [/per[uú]/i, "PEN"],
  [/brasil|brazil/i, "BRL"],
  [/espa[nñ]a|spain/i, "EUR"],
];

function currencyFor(text: string, profile: Profile | null): string {
  if (/d[oó]lar|dollar|usd|us\$|u\$s/i.test(text)) return "USD";
  if (/euro/i.test(text)) return "EUR";
  for (const [pattern, code] of CURRENCY_BY_COUNTRY) {
    if (pattern.test(profile?.location ?? "")) return code;
  }
  return "USD";
}

/**
 * "4.500 pesos", "$4500", "4,500", "12.50 dollars" -> amount. Thousands
 * separators are either dots or commas depending on the speaker, so a group
 * of exactly three digits after the separator means thousands.
 */
export function parsePrice(text: string, profile: Profile | null): { amount: number; currency: string } | null {
  const match = text.match(/\d[\d.,\s]*\d|\d/);
  if (!match) return null;
  const raw = match[0].replace(/\s/g, "");
  let normalized: string;
  if (/^\d{1,3}([.,]\d{3})+$/.test(raw)) normalized = raw.replace(/[.,]/g, "");
  else if (/[.,]\d{1,2}$/.test(raw)) normalized = raw.replace(/[.,](?=\d{3})/g, "").replace(",", ".");
  else normalized = raw.replace(/[.,]/g, "");
  const amount = Number(normalized);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return { amount, currency: currencyFor(text, profile) };
}

const FIELD_TO_ATTRIBUTE: Record<Exclude<MissingField, "price">, ListingDraft["attributes"][number]["key"]> = {
  dimensions: "dimensions",
  material: "material",
  quantity: "quantity",
  condition: "condition",
};

/** Apply one answer. Returns null if a price answer had no number in it. */
export function applyAnswer(
  draft: ListingDraft,
  field: MissingField,
  answer: string,
  profile: Profile | null,
): ListingDraft | null {
  const text = answer.trim();
  if (!text) return null;
  const missing = draft.missing.filter((m) => m.field !== field);

  if (field === "price") {
    const price = parsePrice(text, profile);
    return price ? { ...draft, price, missing } : null;
  }

  const key = FIELD_TO_ATTRIBUTE[field];
  const attributes = [...draft.attributes.filter((a) => a.key !== key), { key, es: text, en: text }];
  return { ...draft, attributes, missing };
}

/**
 * The AI's read-back names what's missing. Once the owner has answered,
 * read back the finished listing instead.
 */
export function readbackFor(draft: ListingDraft, original: ListingDraft, lang: Lang, price: string | null): string {
  if (draft.missing.length > 0 || original.missing.length === 0) return draft.readback[lang];
  const tail =
    lang === "es"
      ? `${price ? `El precio es ${price}. ` : ""}¿Lo publicamos?`
      : `${price ? `The price is ${price}. ` : ""}Shall we post it?`;
  const head = lang === "es" ? "Tu anuncio dice:" : "Your listing says:";
  return `${head} ${draft.title[lang]}. ${draft.short_pitch[lang]} ${tail}`;
}
