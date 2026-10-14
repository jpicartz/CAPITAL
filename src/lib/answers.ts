import type { Interview } from "./productTypes";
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

/** The currency of the owner's country, ignoring any preference. */
export function localCurrency(profile: Profile | null): string {
  for (const [pattern, code] of CURRENCY_BY_COUNTRY) {
    if (pattern.test(profile?.location ?? "")) return code;
  }
  return "USD";
}

/**
 * Which currency a price means. Words win ("dólares", "euros"), then the
 * owner's preferred currency, then the one for their country.
 */
export function currencyFor(text: string, profile: Profile | null): string {
  if (/d[oó]lar|dollar|usd|us\$|u\$s/i.test(text)) return "USD";
  if (/euro/i.test(text)) return "EUR";
  if (profile?.currency) return profile.currency;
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
export function parsePrice(
  text: string,
  profile: Profile | null,
  currency?: string,
): { amount: number; currency: string } | null {
  const match = text.match(/\d[\d.,\s]*\d|\d/);
  if (!match) return null;
  const raw = match[0].replace(/\s/g, "");
  let normalized: string;
  if (/^\d{1,3}([.,]\d{3})+$/.test(raw)) normalized = raw.replace(/[.,]/g, "");
  else if (/[.,]\d{1,2}$/.test(raw)) normalized = raw.replace(/[.,](?=\d{3})/g, "").replace(",", ".");
  else normalized = raw.replace(/[.,]/g, "");
  const amount = Number(normalized);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return { amount, currency: currency ?? currencyFor(text, profile) };
}

/** Apply one answer. Returns null if a price answer had no number in it. */
export function applyAnswer(
  draft: ListingDraft,
  field: MissingField,
  answer: string,
  profile: Profile | null,
  currency?: string,
): ListingDraft | null {
  const text = answer.trim();
  if (!text) return null;
  const missing = draft.missing.filter((m) => m.field !== field);

  if (field === "price") {
    const price = parsePrice(text, profile, currency);
    return price ? { ...draft, price, missing } : null;
  }

  // Missing-field names match attribute keys (dimensions, material, ...), and
  // anything off-list still lands as its own attribute rather than vanishing.
  const attributes = [...draft.attributes.filter((a) => a.key !== field), { key: field, es: text, en: text }];
  return { ...draft, attributes, missing };
}

/**
 * Put the questions-screen answers onto a draft without the AI. Used for the
 * saved example (offline demo mode), where no model is there to weave them
 * in: the owner's words go in as they are, in both languages.
 */
export function applyInterview(draft: ListingDraft, interview: Interview | undefined): ListingDraft {
  if (!interview) return draft;
  const answered = new Map(interview.answers.map((a) => [a.field, a.answer]));
  const attributes = [
    ...draft.attributes.filter((a) => !answered.has(a.key)),
    ...interview.answers.map((a) => ({ key: a.field, es: a.both?.es ?? a.answer, en: a.both?.en ?? a.answer })),
  ];
  const gone = new Set([...answered.keys(), ...interview.skipped, ...(interview.price ? ["price"] : [])]);
  return {
    ...draft,
    attributes,
    price: interview.price ?? draft.price,
    missing: draft.missing.filter((m) => !gone.has(m.field)),
  };
}

/**
 * The AI's read-back names what's missing. Once the owner has answered,
 * read back the finished listing instead.
 */
export function readbackFor(draft: ListingDraft, original: ListingDraft, lang: Lang, price: string | null): string {
  // Untouched since the AI wrote it: its own read-back is still accurate.
  if (draft.missing.length === original.missing.length) return draft.readback[lang];
  const tail =
    lang === "es"
      ? `${price ? `El precio es ${price}. ` : ""}¿Lo publicamos?`
      : `${price ? `The price is ${price}. ` : ""}Shall we post it?`;
  const head = lang === "es" ? "Tu anuncio dice:" : "Your listing says:";
  return `${head} ${draft.title[lang]}. ${draft.short_pitch[lang]} ${tail}`;
}
