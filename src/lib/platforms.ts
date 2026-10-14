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
  /** Initials shown on the store's colored square. */
  short: string;
  color: string;
  ink: string;
  blurb: Record<Lang, string>;
  /** The store's official seller help center, linked from Platform help. */
  helpUrl: string;
  /** Food delivery: a courier picks the order up, so there's nothing to ship. */
  delivery?: boolean;
  createUrl?: string;
}

export const PLATFORMS: PlatformMeta[] = [
  {
    id: "shopify",
    name: "Shopify",
    mode: "connected",
    listingLang: "owner",
    short: "S",
    color: "#7ab648",
    ink: "#ffffff",
    blurb: { es: "Tu propia tienda online", en: "Your own online store" },
    helpUrl: "https://help.shopify.com",
  },
  {
    id: "facebook",
    name: "Facebook Marketplace",
    mode: "guided",
    listingLang: "owner",
    short: "FB",
    color: "#1877f2",
    ink: "#ffffff",
    blurb: { es: "Vende a gente cerca tuyo", en: "Sell to people nearby" },
    helpUrl: "https://www.facebook.com/help",
    createUrl: "https://www.facebook.com/marketplace/create/item",
  },
  {
    id: "instagram",
    name: "Instagram",
    mode: "guided",
    listingLang: "owner",
    short: "IG",
    color: "#e1306c",
    ink: "#ffffff",
    blurb: { es: "Muestra tus productos con fotos", en: "Show your products in photos" },
    helpUrl: "https://help.instagram.com",
    createUrl: "https://www.instagram.com/",
  },
  {
    id: "etsy",
    name: "Etsy",
    mode: "connected",
    listingLang: "en",
    short: "E",
    color: "#f1641e",
    ink: "#ffffff",
    blurb: { es: "Hecho a mano, compradores de todo el mundo", en: "Handmade, buyers worldwide" },
    helpUrl: "https://help.etsy.com",
  },
  {
    id: "ebay",
    name: "eBay",
    mode: "connected",
    listingLang: "en",
    short: "eB",
    color: "#0064d2",
    ink: "#ffffff",
    blurb: { es: "Subastas y precio fijo", en: "Auctions and fixed price" },
    helpUrl: "https://www.ebay.com/help/home",
  },
  {
    id: "mercadolibre",
    name: "Mercado Libre",
    mode: "connected",
    listingLang: "es",
    short: "ML",
    color: "#ffe600",
    ink: "#2d3277",
    blurb: { es: "El mercado más grande de Latinoamérica", en: "Latin America's biggest marketplace" },
    helpUrl: "https://www.mercadolibre.com.uy/ayuda",
  },
  {
    id: "whatnot",
    name: "Whatnot",
    mode: "guided",
    listingLang: "owner",
    short: "W",
    color: "#7c3aed",
    ink: "#ffffff",
    blurb: { es: "Vende en vivo por video", en: "Sell live on video" },
    helpUrl: "https://help.whatnot.com",
    createUrl: "https://www.whatnot.com/",
  },
  /*
    Food delivery. Both have menu APIs only for POS and integration partners,
    so for a small seller they are guided: CAPITAL prepares each menu field to
    paste into the merchant portal.
  */
  {
    id: "ubereats",
    name: "Uber Eats",
    mode: "guided",
    listingLang: "owner",
    short: "UE",
    color: "#06c167",
    ink: "#ffffff",
    blurb: { es: "Entrega de comida a domicilio", en: "Food delivery near you" },
    helpUrl: "https://help.uber.com/merchants-and-restaurants",
    createUrl: "https://merchants.ubereats.com/",
    delivery: true,
  },
  {
    id: "doordash",
    name: "DoorDash",
    mode: "guided",
    listingLang: "owner",
    short: "DD",
    color: "#ff3008",
    ink: "#ffffff",
    blurb: { es: "Comida y más, entregado a domicilio", en: "Food and more, delivered" },
    helpUrl: "https://help.doordash.com/en-us/merchants",
    createUrl: "https://merchants.doordash.com/",
    delivery: true,
  },
];

export function isDelivery(id: PlatformId): boolean {
  return Boolean(platformMeta(id).delivery);
}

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

export function formatMoney(amount: number, currency: string | null | undefined, lang: Lang): string {
  // Uruguayan pesos print as a bare "$" in Spanish, which reads as dollars to
  // anyone else (judges included). "$U" is how Uruguay writes it.
  if (currency === "UYU") {
    const digits = new Intl.NumberFormat(lang === "es" ? "es-UY" : "en-US", { maximumFractionDigits: amount % 1 === 0 ? 0 : 2 });
    return `$U ${digits.format(amount)}`;
  }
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

export function formatPrice(draft: ListingDraft, lang: Lang): string | null {
  const { amount, currency } = draft.price;
  return amount == null ? null : formatMoney(amount, currency, lang);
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
        { key: "materials", label: uiLang === "es" ? "Materiales" : "Materials", value: attr(draft, "material", "en") ?? "—" },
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
        { key: "title", label: label(L.title), value: clip(draft.title.es, 60) },
        { key: "condition", label: label(L.condition), value: attr(draft, "condition", "es") ?? "Nuevo" },
        { key: "price", label: label(L.price), value: formatPrice(draft, "es") ?? "—" },
        { key: "attributes", label: uiLang === "es" ? "Características" : "Item details", value: specifics.join("\n") || "—", multiline: true },
        { key: "description", label: label(L.description), value: draft.description.es, multiline: true },
      ];

    case "instagram": {
      const hashtags = (lang === "es" ? draft.tags_es : draft.tags_en)
        .slice(0, 8)
        .map((tag) => `#${tag.replace(/[^\p{L}\p{N}]/gu, "")}`)
        .join(" ");
      const caption = [
        draft.short_pitch[lang],
        specifics.length ? specifics.join(" · ") : null,
        formatPrice(draft, lang) ? `${lang === "es" ? "Precio" : "Price"}: ${price}` : null,
        lang === "es" ? "Escríbeme por mensaje para comprarlo." : "Send me a message to buy it.",
      ]
        .filter(Boolean)
        .join("\n\n");
      return [
        { key: "caption", label: uiLang === "es" ? "Texto de la publicación" : "Caption", value: caption, multiline: true },
        { key: "hashtags", label: "Hashtags", value: hashtags },
      ];
    }

    case "ubereats":
    case "doordash": {
      // A menu item, not a product listing. Allergens are never guessed: if the
      // owner didn't say them, the field asks them to fill it in.
      const allergens = attr(draft, "allergens", lang) ?? attr(draft, "ingredients", lang);
      const menuDescription = [draft.short_pitch[lang], specifics.length ? specifics.join(" · ") : null]
        .filter(Boolean)
        .join(" ");
      return [
        { key: "name", label: uiLang === "es" ? "Nombre en el menú" : "Menu item name", value: clip(capitalize(draft.item_name[lang]), 60) },
        { key: "description", label: label(L.description), value: clip(menuDescription, 220), multiline: true },
        { key: "price", label: label(L.price), value: price },
        { key: "category", label: uiLang === "es" ? "Sección del menú" : "Menu category", value: draft.category[lang] },
        {
          key: "allergens",
          label: uiLang === "es" ? "Ingredientes y alérgenos" : "Ingredients and allergens",
          value:
            allergens ??
            (lang === "es"
              ? "Complétalo tú: CAPITAL no adivina ingredientes ni alérgenos."
              : "Fill this in yourself: CAPITAL never guesses ingredients or allergens."),
        },
      ];
    }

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
