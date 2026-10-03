import type { ListingDraft } from "./schema";
import type { Lang, PlatformId, Profile } from "./types";

/*
  The marketplace agent. Claude writes one master listing; this file reshapes
  it for each store's fields, limits and tone. It is deterministic on purpose:
  instant, free, and it never drifts from what the owner approved.

  All publishing is simulated for the demo. "connected" stores stand for ones
  with a partner API (we'd create a draft for the owner); "guided" stores have
  no listing API, so the owner copies and pastes with our help.
*/

export interface PlatformMeta {
  id: PlatformId;
  name: string;
  mode: "connected" | "guided";
  /** Language the listing is written in for this store's buyers. */
  listingLang: "owner" | Lang;
  color: string;
  ink: string;
  blurb: Record<Lang, string>;
  createUrl?: string;
}

export const PLATFORMS: PlatformMeta[] = [
  {
    id: "shopify",
    name: "Shopify",
    mode: "connected",
    listingLang: "owner",
    color: "#5e8e3e",
    ink: "#ffffff",
    blurb: { es: "Tu propia tienda online", en: "Your own online store" },
  },
  {
    id: "facebook",
    name: "Facebook Marketplace",
    mode: "guided",
    listingLang: "owner",
    color: "#1877f2",
    ink: "#ffffff",
    blurb: { es: "Vende a gente cerca tuyo", en: "Sell to people nearby" },
    createUrl: "https://www.facebook.com/marketplace/create/item",
  },
  {
    id: "etsy",
    name: "Etsy",
    mode: "connected",
    listingLang: "en",
    color: "#f1641e",
    ink: "#ffffff",
    blurb: { es: "Hecho a mano, compradores de todo el mundo", en: "Handmade, buyers worldwide" },
  },
  {
    id: "ebay",
    name: "eBay",
    mode: "connected",
    listingLang: "en",
    color: "#0064d2",
    ink: "#ffffff",
    blurb: { es: "Subastas y precio fijo", en: "Auctions and fixed price" },
  },
  {
    id: "mercadolibre",
    name: "Mercado Libre",
    mode: "connected",
    listingLang: "es",
    color: "#ffe600",
    ink: "#2d3277",
    blurb: { es: "El mercado más grande de Latinoamérica", en: "Latin America's biggest marketplace" },
  },
  {
    id: "whatnot",
    name: "Whatnot",
    mode: "guided",
    listingLang: "owner",
    color: "#1b1b1b",
    ink: "#ffd400",
    blurb: { es: "Vende en vivo por video", en: "Sell live on video" },
    createUrl: "https://www.whatnot.com/",
  },
];

export function platformMeta(id: PlatformId): PlatformMeta {
  return PLATFORMS.find((p) => p.id === id)!;
}

export function listingLangFor(id: PlatformId, owner: Lang): Lang {
  const pref = platformMeta(id).listingLang;
  return pref === "owner" ? owner : pref;
}

export interface VariantField {
  key: string;
  label: string;
  value: string;
  multiline?: boolean;
}

export function formatPrice(draft: ListingDraft, lang: Lang): string | null {
  const { amount, currency } = draft.price;
  if (amount == null) return null;
  try {
    return new Intl.NumberFormat(lang === "es" ? "es-UY" : "en-US", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency ?? ""} ${amount}`.trim();
  }
}

function attr(draft: ListingDraft, key: string, lang: Lang): string | null {
  const found = draft.attributes.find((a) => a.key === key);
  return found ? found[lang] : null;
}

function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function withColor(name: string, color: string | null): string {
  return color && !name.toLowerCase().includes(color.toLowerCase()) ? `${name} ${color.toLowerCase()}` : name;
}

function city(profile: Profile | null): string {
  return profile?.location.split(",")[0]?.trim() || "";
}

const L = {
  title: { es: "Título", en: "Title" },
  description: { es: "Descripción", en: "Description" },
  price: { es: "Precio", en: "Price" },
  category: { es: "Categoría", en: "Category" },
  condition: { es: "Estado", en: "Condition" },
  tags: { es: "Etiquetas", en: "Tags" },
} as const;

/**
 * Build the fields one store asks for. `uiLang` labels the fields for the
 * owner; the values are in the store's listing language.
 */
export function buildVariant(
  id: PlatformId,
  draft: ListingDraft,
  profile: Profile | null,
  uiLang: Lang,
): VariantField[] {
  const lang = listingLangFor(id, profile?.language ?? "es");
  const price = formatPrice(draft, lang) ?? "—";
  const condition =
    attr(draft, "condition", lang) ?? (lang === "es" ? "Nuevo, hecho a mano" : "New, handmade");
  const material = attr(draft, "material", lang);
  const color = attr(draft, "color", lang);
  const dims = attr(draft, "dimensions", lang);
  const label = (l: { es: string; en: string }) => l[uiLang];

  const specifics = [
    material && `Material: ${material}`,
    color && `Color: ${color}`,
    dims && `${lang === "es" ? "Medidas" : "Size"}: ${dims}`,
  ].filter(Boolean) as string[];

  switch (id) {
    case "shopify":
      return [
        { key: "title", label: label(L.title), value: draft.title[lang] },
        { key: "description", label: label(L.description), value: draft.description[lang], multiline: true },
        { key: "price", label: label(L.price), value: price },
        { key: "type", label: uiLang === "es" ? "Tipo de producto" : "Product type", value: draft.category[lang] },
        { key: "tags", label: label(L.tags), value: (lang === "es" ? draft.tags_es : draft.tags_en).join(", ") },
        { key: "seo", label: uiLang === "es" ? "Título para Google" : "SEO title", value: clip(draft.title[lang], 70) },
      ];

    case "facebook": {
      const pickup = city(profile);
      const body = [
        draft.short_pitch[lang],
        specifics.length ? specifics.map((s) => `• ${s}`).join("\n") : null,
        pickup ? (lang === "es" ? `Retiro en ${pickup} o envío.` : `Pickup in ${pickup} or shipping.`) : null,
      ]
        .filter(Boolean)
        .join("\n\n");
      return [
        { key: "title", label: label(L.title), value: clip(capitalize(withColor(draft.item_name[lang], color)), 60) },
        { key: "price", label: label(L.price), value: price },
        { key: "category", label: label(L.category), value: draft.category[lang] },
        { key: "condition", label: label(L.condition), value: condition },
        { key: "description", label: label(L.description), value: body, multiline: true },
      ];
    }

    case "etsy": {
      const tags = draft.tags_en.slice(0, 13).map((t) => clip(t, 20));
      return [
        { key: "title", label: label(L.title), value: clip([draft.title.en, ...draft.tags_en.slice(0, 2)].join(" | "), 140) },
        { key: "about", label: uiLang === "es" ? "Sobre este artículo" : "About this listing", value: "I did · A finished product · Made to order" },
        { key: "description", label: label(L.description), value: draft.description.en, multiline: true },
        { key: "price", label: label(L.price), value: formatPrice(draft, "en") ?? "—" },
        { key: "tags", label: `${label(L.tags)} (${tags.length}/13)`, value: tags.join(", ") },
        { key: "materials", label: "Materials", value: attr(draft, "material", "en") ?? "—" },
      ];
    }

    case "ebay":
      return [
        { key: "title", label: label(L.title), value: clip(draft.title.en, 80) },
        { key: "condition", label: label(L.condition), value: attr(draft, "condition", "en") ?? "New" },
        {
          key: "specifics",
          label: uiLang === "es" ? "Características" : "Item specifics",
          value: ["Brand: Handmade", ...specifics].join("\n"),
          multiline: true,
        },
        { key: "description", label: label(L.description), value: draft.description.en, multiline: true },
        { key: "price", label: uiLang === "es" ? "Precio fijo" : "Buy It Now", value: formatPrice(draft, "en") ?? "—" },
      ];

    case "mercadolibre":
      return [
        { key: "title", label: "Título", value: clip(draft.title.es, 60) },
        { key: "condition", label: "Condición", value: "Nuevo" },
        { key: "price", label: "Precio", value: formatPrice(draft, "es") ?? "—" },
        { key: "attributes", label: "Características", value: specifics.join("\n") || "—", multiline: true },
        { key: "description", label: "Descripción", value: draft.description.es, multiline: true },
      ];

    case "whatnot": {
      const points = [draft.short_pitch[lang], ...specifics].map((p) => `• ${p}`).join("\n");
      return [
        { key: "title", label: uiLang === "es" ? "Título del show" : "Show title", value: clip(draft.title[lang], 60) },
        { key: "points", label: uiLang === "es" ? "Qué decir en vivo" : "Talking points", value: points, multiline: true },
        { key: "category", label: label(L.category), value: draft.category[lang] },
        {
          key: "price",
          label: uiLang === "es" ? "Precio / puja inicial" : "Price / starting bid",
          value: price,
        },
      ];
    }
  }
}
