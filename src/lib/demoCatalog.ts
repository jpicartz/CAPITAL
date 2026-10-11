import type { ListingDraft } from "./schema";
import type { Listing, PlatformId } from "./types";

/*
  Four products the demo account already has posted, so Products and
  Resultados aren't empty when the presenter logs in as Lúcia.

  They are samples, flagged `sample`, written by hand in the same shape the AI
  produces. The pictures are simple drawings, not photos: swap in real photos
  of the team's own products when they exist. Created dates are set back from
  the moment the demo account is loaded, which is what gives them a history.
*/

const DAY = 86_400_000;

const BG = "#efe7da";
const svg = (body: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800"><rect width="800" height="800" fill="${BG}"/>${body}</svg>`,
  )}`;

const PICTURES = {
  wallet: svg(
    `<rect x="170" y="250" width="460" height="300" rx="34" fill="#9a5a2e"/>` +
      `<rect x="170" y="250" width="460" height="120" rx="34" fill="#86491f"/>` +
      `<rect x="194" y="274" width="412" height="252" rx="20" fill="none" stroke="#d9b48a" stroke-width="5" stroke-dasharray="14 12"/>` +
      `<rect x="520" y="352" width="150" height="96" rx="24" fill="#86491f"/>` +
      `<circle cx="618" cy="400" r="20" fill="#c9a24a"/>`,
  ),
  belt: svg(
    `<g transform="rotate(-12 400 400)">` +
      `<rect x="90" y="352" width="620" height="96" rx="16" fill="#6f3d1c"/>` +
      `<rect x="106" y="366" width="588" height="68" rx="8" fill="none" stroke="#c8a27a" stroke-width="4" stroke-dasharray="12 10"/>` +
      `<rect x="560" y="322" width="150" height="156" rx="22" fill="none" stroke="#c9a24a" stroke-width="26"/>` +
      `<rect x="575" y="388" width="110" height="24" rx="12" fill="#c9a24a"/>` +
      [180, 250, 320, 390, 460].map((x) => `<circle cx="${x}" cy="400" r="11" fill="${BG}"/>`).join("") +
      `</g>`,
  ),
  cardholder: svg(
    `<rect x="250" y="210" width="300" height="130" rx="18" fill="#f4efe6" stroke="#cfc6b6" stroke-width="5"/>` +
      `<rect x="290" y="244" width="120" height="16" rx="8" fill="#cfc6b6"/>` +
      `<rect x="220" y="270" width="360" height="320" rx="34" fill="#2b2a2a"/>` +
      `<path d="M220 370 L580 320 L580 590 Q580 590 546 590 L254 590 Q220 590 220 556 Z" fill="#3a3838"/>` +
      `<rect x="246" y="296" width="308" height="268" rx="20" fill="none" stroke="#8a8580" stroke-width="5" stroke-dasharray="14 12"/>`,
  ),
  satchel: svg(
    `<path d="M250 300 Q400 90 550 300" fill="none" stroke="#5d3317" stroke-width="26"/>` +
      `<rect x="170" y="290" width="460" height="350" rx="44" fill="#8a4d24"/>` +
      `<path d="M170 334 Q170 290 214 290 L586 290 Q630 290 630 334 L630 470 Q400 560 170 470 Z" fill="#6f3d1c"/>` +
      [300, 500]
        .map(
          (x) =>
            `<rect x="${x - 24}" y="430" width="48" height="150" rx="12" fill="#5d3317"/>` +
            `<rect x="${x - 34}" y="500" width="68" height="56" rx="10" fill="none" stroke="#c9a24a" stroke-width="14"/>`,
        )
        .join(""),
  ),
};

interface Sample {
  id: string;
  daysAgo: number;
  photo: string;
  stores: PlatformId[];
  draft: ListingDraft;
}

const SAMPLES: Sample[] = [
  {
    id: "demo-satchel",
    daysAgo: 33,
    photo: PICTURES.satchel,
    stores: ["shopify", "etsy", "facebook"],
    draft: {
      item_name: { es: "morral de cuero", en: "leather satchel" },
      title: {
        es: "Morral de cuero marrón hecho a mano, con dos hebillas",
        en: "Handmade Brown Leather Satchel with Two Buckles",
      },
      description: {
        es: "Cuero vacuno marrón, cortado y cosido a mano en mi taller de Montevideo.\n\nLa solapa se cierra con dos hebillas de bronce y la correa regulable permite llevarlo cruzado o al hombro.\n\n• Cuero vacuno\n• Color marrón\n• 36 × 28 × 10 cm\n• Solapa con dos hebillas de bronce\n• Bolsillo interior\n\nEscríbeme si tienes alguna pregunta.",
        en: "Brown cowhide leather, cut and stitched by hand in my Montevideo workshop.\n\nThe flap closes with two bronze buckles, and the adjustable strap lets you wear it across the body or on the shoulder.\n\n• Cowhide leather\n• Brown\n• 36 × 28 × 10 cm (14 × 11 × 4 in)\n• Flap with two bronze buckles\n• Inside pocket\n\nSend me a message with any questions.",
      },
      short_pitch: {
        es: "Un morral de cuero marrón hecho a mano, con dos hebillas de bronce.",
        en: "A handmade brown leather satchel with two bronze buckles.",
      },
      category: { es: "Carteras y bolsos", en: "Bags & purses" },
      attributes: [
        { key: "material", es: "Cuero vacuno", en: "Cowhide leather" },
        { key: "color", es: "Marrón", en: "Brown" },
        { key: "dimensions", es: "36 × 28 × 10 cm", en: "36 × 28 × 10 cm (14 × 11 × 4 in)" },
        { key: "closure", es: "Solapa con dos hebillas de bronce", en: "Flap with two bronze buckles" },
        { key: "strap", es: "Correa regulable", en: "Adjustable strap" },
        { key: "interior", es: "Bolsillo interior", en: "Inside pocket" },
        { key: "condition", es: "Nuevo, hecho a mano", en: "New, handmade" },
      ],
      tags_en: ["leather satchel", "handmade bag", "messenger bag", "brown leather bag", "crossbody bag", "made in uruguay"],
      tags_es: ["morral de cuero", "bolso de cuero", "hecho a mano", "bandolera", "cuero uruguayo"],
      price: { amount: 6900, currency: "UYU" },
      missing: [],
      readback: {
        es: "Tu anuncio dice: morral de cuero marrón hecho a mano, con dos hebillas de bronce y correa regulable. El precio es seis mil novecientos pesos.",
        en: "Your listing says: a handmade brown leather satchel with two bronze buckles and an adjustable strap. The price is six thousand nine hundred pesos.",
      },
      photo_tip: {
        es: "Suma una foto con el morral abierto para que se vea el interior.",
        en: "Add a photo with the satchel open so buyers can see inside.",
      },
    },
  },
  {
    id: "demo-wallet",
    daysAgo: 26,
    photo: PICTURES.wallet,
    stores: ["shopify", "etsy"],
    draft: {
      item_name: { es: "billetera de cuero", en: "leather wallet" },
      title: {
        es: "Billetera de cuero color suela, cosida a mano",
        en: "Hand-Stitched Tan Leather Wallet with Snap",
      },
      description: {
        es: "Cuero vacuno color suela con costura a mano en hilo claro, hecha en mi taller de Montevideo.\n\nCierra con un broche a presión y tiene lugar para billetes y tarjetas.\n\n• Cuero vacuno\n• Color suela\n• 19 × 10 cm cerrada\n• Broche a presión\n• 6 ranuras para tarjetas\n\nEscríbeme si quieres saber más.",
        en: "Tan cowhide with hand stitching in a light thread, made in my Montevideo workshop.\n\nIt closes with a snap and has room for bills and cards.\n\n• Cowhide leather\n• Tan\n• 19 × 10 cm closed (7.5 × 4 in)\n• Snap closure\n• 6 card slots\n\nSend me a message if you'd like to know more.",
      },
      short_pitch: {
        es: "Una billetera de cuero color suela, cosida a mano.",
        en: "A tan leather wallet, stitched by hand.",
      },
      category: { es: "Billeteras", en: "Wallets" },
      attributes: [
        { key: "material", es: "Cuero vacuno", en: "Cowhide leather" },
        { key: "color", es: "Color suela", en: "Tan" },
        { key: "dimensions", es: "19 × 10 cm cerrada", en: "19 × 10 cm closed (7.5 × 4 in)" },
        { key: "closure", es: "Broche a presión", en: "Snap closure" },
        { key: "interior", es: "6 ranuras para tarjetas", en: "6 card slots" },
        { key: "condition", es: "Nueva, hecha a mano", en: "New, handmade" },
      ],
      tags_en: ["leather wallet", "handmade wallet", "tan leather", "hand stitched", "snap wallet", "made in uruguay"],
      tags_es: ["billetera de cuero", "billetera artesanal", "hecho a mano", "cuero uruguayo"],
      price: { amount: 1800, currency: "UYU" },
      missing: [],
      readback: {
        es: "Tu anuncio dice: billetera de cuero color suela, cosida a mano, con broche a presión. El precio es mil ochocientos pesos.",
        en: "Your listing says: a tan leather wallet, stitched by hand, with a snap closure. The price is one thousand eight hundred pesos.",
      },
      photo_tip: {
        es: "Muestra la billetera abierta, con una tarjeta en una ranura.",
        en: "Show the wallet open, with a card in one slot.",
      },
    },
  },
  {
    id: "demo-belt",
    daysAgo: 19,
    photo: PICTURES.belt,
    stores: ["shopify", "facebook"],
    draft: {
      item_name: { es: "cinturón de cuero", en: "leather belt" },
      title: {
        es: "Cinturón de cuero marrón oscuro con hebilla de bronce",
        en: "Dark Brown Leather Belt with Bronze Buckle",
      },
      description: {
        es: "Una tira de cuero vacuno marrón oscuro con hebilla de bronce, cortada y terminada a mano.\n\nTiene cinco ojales, así que se ajusta a varias medidas de cintura.\n\n• Cuero vacuno\n• Marrón oscuro\n• 110 cm de largo, 3,5 cm de ancho\n• Hebilla de bronce\n• 5 ojales\n\nEscríbeme si necesitas otra medida.",
        en: "A strip of dark brown cowhide with a bronze buckle, cut and finished by hand.\n\nIt has five holes, so it adjusts to several waist sizes.\n\n• Cowhide leather\n• Dark brown\n• 110 cm long, 3.5 cm wide (43 × 1.4 in)\n• Bronze buckle\n• 5 holes\n\nSend me a message if you need a different length.",
      },
      short_pitch: {
        es: "Un cinturón de cuero marrón oscuro con hebilla de bronce.",
        en: "A dark brown leather belt with a bronze buckle.",
      },
      category: { es: "Cinturones", en: "Belts" },
      attributes: [
        { key: "material", es: "Cuero vacuno", en: "Cowhide leather" },
        { key: "color", es: "Marrón oscuro", en: "Dark brown" },
        { key: "dimensions", es: "110 cm de largo, 3,5 cm de ancho", en: "110 cm long, 3.5 cm wide (43 × 1.4 in)" },
        { key: "closure", es: "Hebilla de bronce", en: "Bronze buckle" },
        { key: "condition", es: "Nuevo, hecho a mano", en: "New, handmade" },
      ],
      tags_en: ["leather belt", "handmade belt", "brown leather belt", "bronze buckle", "made in uruguay"],
      tags_es: ["cinturón de cuero", "cinto de cuero", "hecho a mano", "hebilla de bronce"],
      price: { amount: 2400, currency: "UYU" },
      missing: [],
      readback: {
        es: "Tu anuncio dice: cinturón de cuero marrón oscuro con hebilla de bronce, de ciento diez centímetros. El precio es dos mil cuatrocientos pesos.",
        en: "Your listing says: a dark brown leather belt with a bronze buckle, one hundred and ten centimeters long. The price is two thousand four hundred pesos.",
      },
      photo_tip: {
        es: "Sácale una foto enrollado y otra estirado junto a una cinta métrica.",
        en: "Take one photo of it rolled up and one laid flat next to a measuring tape.",
      },
    },
  },
  {
    id: "demo-cardholder",
    daysAgo: 12,
    photo: PICTURES.cardholder,
    stores: ["shopify", "etsy"],
    draft: {
      item_name: { es: "tarjetero de cuero", en: "leather card holder" },
      title: {
        es: "Tarjetero de cuero negro, cosido a mano",
        en: "Hand-Stitched Black Leather Card Holder",
      },
      description: {
        es: "Cuero vacuno negro con costura a mano en hilo gris, del tamaño justo para el bolsillo.\n\nTiene dos ranuras y un compartimento central para billetes doblados.\n\n• Cuero vacuno\n• Negro\n• 10 × 7,5 cm\n• 2 ranuras y 1 compartimento\n\nEscríbeme si tienes alguna pregunta.",
        en: "Black cowhide with hand stitching in gray thread, sized to fit a pocket.\n\nIt has two slots and a center pocket for folded bills.\n\n• Cowhide leather\n• Black\n• 10 × 7.5 cm (4 × 3 in)\n• 2 slots and 1 center pocket\n\nSend me a message with any questions.",
      },
      short_pitch: {
        es: "Un tarjetero de cuero negro, cosido a mano.",
        en: "A black leather card holder, stitched by hand.",
      },
      category: { es: "Tarjeteros", en: "Card holders" },
      attributes: [
        { key: "material", es: "Cuero vacuno", en: "Cowhide leather" },
        { key: "color", es: "Negro", en: "Black" },
        { key: "dimensions", es: "10 × 7,5 cm", en: "10 × 7.5 cm (4 × 3 in)" },
        { key: "interior", es: "2 ranuras y 1 compartimento", en: "2 slots and 1 center pocket" },
        { key: "condition", es: "Nuevo, hecho a mano", en: "New, handmade" },
      ],
      tags_en: ["leather card holder", "card wallet", "black leather", "hand stitched", "slim wallet", "made in uruguay"],
      tags_es: ["tarjetero de cuero", "porta tarjetas", "hecho a mano", "cuero negro"],
      price: { amount: 950, currency: "UYU" },
      missing: [],
      readback: {
        es: "Tu anuncio dice: tarjetero de cuero negro, cosido a mano, con dos ranuras. El precio es novecientos cincuenta pesos.",
        en: "Your listing says: a black leather card holder, stitched by hand, with two slots. The price is nine hundred and fifty pesos.",
      },
      photo_tip: {
        es: "Ponle una tarjeta asomando para que se entienda el tamaño.",
        en: "Leave a card peeking out so the size is clear.",
      },
    },
  },
];

/** The sample products, newest first, dated back from `now`. */
export function sampleListings(now: number): Listing[] {
  return [...SAMPLES]
    .sort((a, b) => a.daysAgo - b.daysAgo)
    .map((s) => ({
      id: s.id,
      createdAt: now - s.daysAgo * DAY,
      photo: s.photo,
      transcript: "",
      draft: s.draft,
      originalDraft: s.draft,
      draftSource: "backup" as const,
      productType: "bags",
      sample: true,
      platforms: Object.fromEntries(s.stores.map((p) => [p, "listed" as const])),
      guidedCopied: {},
    }));
}
