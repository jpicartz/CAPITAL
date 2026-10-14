import { isDelivery } from "./platforms";
import { summarize, type PriceComparable, type PriceResearch } from "./pricing";
import type { Understanding } from "./productTypes";
import type { ListingDraft, ShipGuide } from "./schema";
import type { Profile, Sale } from "./types";

/*
  The safety net. If the venue wifi dies or the API errors mid-pitch, offline
  demo mode uses these instead and the demo keeps going. Better still:
  rehearse once with the real knife, then "Save last result as backup" in
  the demo panel so the fallback matches the prop exactly.

  Everything below was produced by the real AI on 2026-10-14 from the script
  further down (with a drawing standing in for the photo), then lightly
  edited where the drawing showed something the real knife may not (a rivet
  count). The listing deliberately has no price, so the "we never guess, we
  ask" moment still happens offline.

  The demo maker follows the pitch deck's opening story, a bladesmith in
  Uruguay. Raúl and "Cuchillos Raúl" are placeholder names: use the real
  maker's name if he agrees to be in the demo.
*/

export const DEMO_PROFILE: Profile = {
  name: "Raúl",
  email: "raul@example.com",
  businessName: "Cuchillos Raúl",
  businessType: "Cuchillería",
  location: "Montevideo, Uruguay",
  language: "es",
};

/**
 * What the presenter says to match the saved listing. It leaves out the
 * steel and the blade length on purpose: those are what the AI asks.
 */
export const DEMO_SCRIPT =
  "Es un cuchillo criollo que forjo yo a mano en mi taller de Montevideo. El mango es de madera de guayubira con remaches de bronce y viene con funda de cuero. Tengo dos disponibles.";

/** What the understand step returned for the script: everything said is known; the steel and the blade length are asked. */
export const GOLDEN_UNDERSTANDING: Understanding = {
  productType: "knives_tools",
  itemName: { es: "Cuchillo criollo forjado a mano", en: "Handmade criollo knife" },
  known: [
    { field: "handmade", es: "Forjado a mano", en: "Forged by hand" },
    { field: "handle", es: "Mango de madera de guayubira", en: "Guayubira wood handle" },
    { field: "sheath", es: "Con funda de cuero", en: "Comes with leather sheath" },
    { field: "quantity", es: "2 disponibles", en: "2 available" },
  ],
  questions: [
    {
      field: "material",
      label: { es: "Acero", en: "Steel" },
      question: { es: "¿De qué acero es la hoja?", en: "What steel is the blade made of?" },
      kind: "choice",
      options: [
        { es: "Acero al carbono", en: "Carbon steel" },
        { es: "Acero inoxidable", en: "Stainless steel" },
        { es: "Acero para resorte", en: "Spring steel" },
        { es: "Acero de herramienta", en: "Tool steel" },
      ],
      units: [],
      required: true,
    },
    {
      field: "dimensions",
      label: { es: "Largo de la hoja", en: "Blade length" },
      question: { es: "¿Cuánto mide la hoja de largo?", en: "How long is the blade?" },
      kind: "number",
      options: [],
      units: ["cm", "in"],
      required: true,
    },
  ],
  priceKnown: false,
};

/**
 * The understand step without the internet: the result saved at rehearsal,
 * or the knife's. Offline mode replays one known product from start to
 * finish (questions, listing, prices, shipping), so every step matches.
 */
export function offlineUnderstanding(saved?: Understanding): Understanding {
  return saved ?? GOLDEN_UNDERSTANDING;
}

/*
  Price research for the knife, saved from real searches on 2026-10-14 so
  offline mode has something true to show. The screen labels it as a saved
  example with its date: prices move, and these are not live. In dollars the
  search found few close matches and suggested nothing; that is kept as is.
*/
const SAVED_ON = Date.UTC(2026, 9, 14, 15, 10);

const SAVED_PRICES: Record<string, { comparables: PriceComparable[]; proposed: number | null; note: PriceResearch["note"] }> = {
  UYU: {
    comparables: [
      { title: { es: "Cuchillo criollo artesanal forjado", en: "Handmade forged criollo knife" }, price: 6400, store: "Mercado Libre Uruguay", url: "https://listado.mercadolibre.com.uy/cuchillos-criollos-artesanales", close: true },
      { title: { es: "Cuchillo criollo de 14 cm de hoja con cabo de plata y oro", en: "Criollo knife, 14 cm blade, silver and gold handle" }, price: 8000, store: "Mercado Libre Uruguay", url: "https://listado.mercadolibre.com.uy/cuchillos-criollos-uruguayos", close: false },
      { title: { es: "Cuchillo muela criollo 14", en: "Muela criollo knife 14" }, price: 3800, store: "Mercado Libre Uruguay", url: "https://listado.mercadolibre.com.uy/cuchillos-criollo", close: true },
      { title: { es: "Cuchillo criollo con funda de cuero", en: "Criollo knife with leather sheath" }, price: 850, store: "Mercado Libre Uruguay", url: "https://listado.mercadolibre.com.uy/coleccionables/cuchillos-criollos-del-uruguay", close: false },
      { title: { es: "Cuchillos criollos artesanales", en: "Handmade criollo knives" }, price: 1500, store: "Mercado Libre Uruguay", url: "https://listado.mercadolibre.com.uy/coleccionables/cuchillos-criollos-del-uruguay", close: false },
      { title: { es: "Cuchillo muela criollo 20a con funda de cuero", en: "Muela criollo 20a knife with leather sheath" }, price: 6990, store: "Mercado Libre Uruguay", url: "https://listado.mercadolibre.com.uy/cuchillos-criollo", close: true },
      { title: { es: "Cuchillo Uruguay", en: "Uruguay knife" }, price: 3680, store: "Mercado Libre Uruguay", url: "https://listado.mercadolibre.com.uy/cuchillos-criollos-uruguayos", close: false },
    ],
    proposed: 6400,
    note: {
      es: "Los precios vienen de listados de Mercado Libre Uruguay. Sugiero un valor cercano al de los cuchillos forjados y artesanales con funda; los de plata y oro o los baratos de serie no son comparables.",
      en: "Prices come from Mercado Libre Uruguay listings. The suggestion sits near forged and handmade knives with a sheath; silver-and-gold or cheap mass-made ones aren't comparable.",
    },
  },
  USD: {
    comparables: [
      { title: { es: "Cuchillo gaucho Bowie forjado a mano, acero al carbono, mango de asta y funda de cuero", en: "Gaucho Bowie knife, hand-forged carbon steel, antler handle, leather sheath" }, price: 250, store: "Etsy", url: "https://www.etsy.com/market/gaucho_knife", close: false },
      { title: { es: "Cuchillo gaucho argentino, hoja inoxidable de 14 cm, mango de cuero y bronce, con funda", en: "Argentine gaucho knife, 5.5\" stainless blade, leather and bronze handle, sheath" }, price: 78.12, store: "Etsy", url: "https://www.etsy.com/market/gaucho_knife", close: false },
      { title: { es: "Cuchillo gaucho estilo Picasso, alpaca y funda de cuero, hoja inoxidable", en: "Picasso-style gaucho knife, alpaca silver, cowhide sheath, stainless blade" }, price: 175, store: "Etsy", url: "https://www.etsy.com/market/gaucho_knife", close: false },
    ],
    proposed: null,
    note: {
      es: "Los precios vienen de Etsy y son pocos, con cuchillos gauchos de otros materiales y tamaños. No hallé suficientes cuchillos iguales al tuyo, así que no sugiero un precio.",
      en: "Prices come from Etsy and are few, for gaucho knives in other materials and sizes. I didn't find enough close matches to yours, so I'm not suggesting a price.",
    },
  },
};

/**
 * Price research without the internet: what was found at rehearsal if it was
 * in this currency, else the knife's saved search, else nothing (never a
 * converted or made-up price).
 */
export function demoPriceResearch(currency: string, rehearsed?: PriceResearch): PriceResearch {
  if (rehearsed?.currency === currency) return { ...rehearsed, source: "backup" };
  const saved = SAVED_PRICES[currency];
  const comparables = saved?.comparables ?? [];
  return {
    currency,
    comparables,
    ...summarize(comparables, saved?.proposed ?? null),
    note: saved?.note ?? { es: "", en: "" },
    searchedAt: SAVED_ON,
    source: "backup",
  };
}

export const GOLDEN_LISTING: ListingDraft = {
  item_name: { es: "cuchillo criollo", en: "criollo knife" },
  title: {
    es: "Cuchillo criollo forjado a mano con mango de guayubira y funda de cuero",
    en: "Hand-Forged Criollo Knife with Guayubira Handle and Leather Sheath",
  },
  description: {
    es: "Forjado a mano en mi taller de Montevideo, este cuchillo criollo combina una hoja de acero gris con un mango de madera de guayubira marrón con remaches de bronce.\n\nViene con su funda de cuero, así que lo recibes listo para guardar. Cada pieza sale de mi forja, no de una línea de producción.\n\n• Forjado a mano en Montevideo\n• Mango de madera de guayubira con remaches de bronce\n• Incluye funda de cuero\n• 2 disponibles\n\nSi quieres saber más, escríbeme y con gusto te cuento.",
    en: "Forged by hand in my workshop in Montevideo, this criollo knife pairs a gray steel blade with a brown guayubira wood handle set with bronze rivets.\n\nIt comes with its own leather sheath, so it arrives ready to put away. Each piece comes out of my forge, not a production line.\n\n• Hand-forged in Montevideo\n• Guayubira wood handle with bronze rivets\n• Leather sheath included\n• 2 available\n\nIf you have questions, send me a message and I'll gladly answer.",
  },
  short_pitch: {
    es: "Cuchillo criollo forjado a mano en Montevideo, con mango de guayubira y funda de cuero.",
    en: "Hand-forged criollo knife from Montevideo, with a guayubira handle and leather sheath.",
  },
  category: { es: "Cuchillos y herramientas", en: "Knives & tools" },
  attributes: [
    { key: "handmade", es: "Forjado a mano", en: "Hand-forged" },
    { key: "handle", es: "Mango de madera de guayubira", en: "Guayubira wood handle" },
    { key: "sheath", es: "Con funda de cuero", en: "Leather sheath included" },
    { key: "rivets", es: "Remaches de bronce", en: "Bronze rivets" },
    { key: "quantity", es: "2 disponibles", en: "2 available" },
  ],
  tags_en: [
    "criollo knife",
    "handmade knife",
    "forged knife",
    "gaucho knife",
    "knife with sheath",
    "leather sheath",
    "wood handle knife",
    "bronze rivets",
    "hand forged",
    "guayubira",
    "artisan knife",
    "uruguay knife",
    "bushcraft knife",
  ],
  tags_es: ["cuchillo criollo", "cuchillo artesanal", "forjado a mano", "cuchillo gaucho", "funda de cuero", "mango de madera", "guayubira", "cuchillería"],
  price: { amount: null, currency: null },
  missing: [
    {
      field: "price",
      question: { es: "¿Cuánto quieres cobrar por este cuchillo?", en: "How much do you want to charge for this knife?" },
    },
  ],
  readback: {
    es: "Tu anuncio dice que es un cuchillo criollo forjado a mano en tu taller de Montevideo, con mango de guayubira, remaches de bronce y funda de cuero, y que tienes dos disponibles. Solo falta una cosa: el precio. ¿Cuánto quieres cobrar?",
    en: "Your listing says this is a criollo knife forged by hand in your Montevideo workshop, with a guayubira handle, bronze rivets and a leather sheath, and that you have two available. Just one thing is missing: the price. How much do you want to charge?",
  },
  photo_tip: {
    es: "Toma la foto con luz natural y muestra el cuchillo junto a su funda de cuero, además de un acercamiento al mango y los remaches.",
    en: "Shoot in natural light and show the knife next to its leather sheath, plus a close-up of the handle and rivets.",
  },
};

export const GOLDEN_GUIDE: ShipGuide = {
  steps: [
    {
      kind: "pack",
      title: { es: "Protege el cuchillo", en: "Protect the knife" },
      detail: {
        es: "Usa una caja un poco más grande que el cuchillo y acolcha todos los lados para que nada se mueva. Deja el cuchillo dentro de su funda de cuero.",
        en: "Use a box slightly larger than the knife and cushion every side so nothing moves. Keep the knife inside its leather sheath.",
      },
      checklist: [
        { es: "Pon el cuchillo en su funda de cuero", en: "Put the knife in its leather sheath" },
        { es: "Envuelve la funda con plástico de burbujas o espuma", en: "Wrap the sheath in bubble wrap or foam" },
        { es: "Rellena los espacios con papel hasta que no se mueva", en: "Fill gaps with paper until nothing moves" },
        {
          es: "Sella con cinta de embalaje ancha (5 cm) y refuerza las uniones; no uses cinta de enmascarar ni cuerda",
          en: "Seal with wide packing tape (5 cm) and reinforce the seams; no masking tape or string",
        },
      ],
      source_ids: ["general-packing"],
    },
    {
      kind: "measure",
      title: { es: "Pesa y mide la caja", en: "Weigh and measure the box" },
      detail: {
        es: "Con la caja ya cerrada, anota el peso y las medidas. El transportista las pide para calcular el envío y el peso debe ser correcto en la etiqueta.",
        en: "With the box closed, write down its weight and size. The carrier needs them for the label, and the weight must be correct.",
      },
      checklist: [
        { es: "Pesa la caja cerrada en una balanza", en: "Weigh the sealed box on a scale" },
        { es: "Mide largo, ancho y alto con una cinta métrica", en: "Measure length, width and height with a tape measure" },
        { es: "Anota los números en un papel", en: "Write the numbers on paper" },
      ],
      source_ids: ["shopify-labels"],
    },
    {
      kind: "label",
      title: { es: "Consigue la etiqueta en Uruguay", en: "Get your label in Uruguay" },
      detail: {
        es: "Shopify no vende etiquetas para tiendas en Uruguay. Compra el envío en un transportista local y guarda el número de seguimiento.",
        en: "Shopify does not sell labels for stores in Uruguay. Buy postage from a local carrier and keep the tracking number.",
      },
      checklist: [
        { es: "Elige un transportista local de Uruguay", en: "Choose a local carrier in Uruguay" },
        { es: "Dale el peso y las medidas que anotaste", en: "Give them the weight and size you wrote down" },
        { es: "Pon la dirección de Ana y la tuya como remitente por fuera de la caja", en: "Put Ana's address and your return address on the outside of the box" },
        { es: "Guarda el número de seguimiento", en: "Save the tracking number" },
      ],
      source_ids: ["shopify-labels", "general-packing"],
    },
    {
      kind: "dropoff",
      title: { es: "Lleva el paquete", en: "Take the package in" },
      detail: {
        es: "Entrega el paquete en la sucursal del transportista que elegiste. Los artículos no indican un plazo de entrega, así que consulta la fecha límite con el transportista.",
        en: "Take the package to your chosen carrier's branch. The articles don't state a drop-off deadline, so ask the carrier about timing.",
      },
      checklist: [
        { es: "Lleva la caja cerrada y rotulada", en: "Bring the sealed, labeled box" },
        { es: "Pide un comprobante de entrega", en: "Ask for a drop-off receipt" },
        { es: "Verifica que el número de seguimiento sea el correcto", en: "Check the tracking number is correct" },
      ],
      source_ids: ["shopify-labels"],
    },
    {
      kind: "message",
      title: { es: "Avisa a Ana", en: "Tell Ana it's on its way" },
      detail: {
        es: "Cuéntale a Ana que su pedido va en camino. Shopify también puede avisarle al marcar el pedido como enviado.",
        en: "Let Ana know her order is on its way. Shopify can also notify her when you mark the order fulfilled.",
      },
      checklist: [
        { es: "Revisa el mensaje sugerido en la app", en: "Read the drafted message in the app" },
        { es: "Envíalo a Ana", en: "Send it to Ana" },
      ],
      source_ids: ["shopify-fulfill"],
    },
    {
      kind: "confirm",
      title: { es: "Marca el pedido como enviado", en: "Mark the order as shipped" },
      detail: {
        es: "En Shopify, abre el pedido #1042 en Orders y haz clic en Mark as fulfilled. Ingresa el seguimiento y deja marcada la notificación al cliente.",
        en: "In Shopify, open order #1042 in Orders and click Mark as fulfilled. Enter the tracking number and keep the customer notification selected.",
      },
      checklist: [
        { es: "Abre Orders y selecciona el pedido #1042", en: "Open Orders and select order #1042" },
        { es: "Haz clic en Mark as fulfilled", en: "Click Mark as fulfilled" },
        { es: "Escribe el número de seguimiento y elige el transportista", en: "Enter the tracking number and choose the carrier" },
        { es: "Deja activada Send a notification to the customer y confirma", en: "Keep Send a notification to the customer selected and confirm" },
      ],
      source_ids: ["shopify-fulfill"],
    },
  ],
  buyer_message: {
    es: "¡Hola Ana! Tu cuchillo criollo (pedido #1042) ya va en camino. Te compartimos el número de seguimiento para que puedas seguirlo. ¡Gracias por tu compra! – Cuchillos Raúl",
    en: "Hi Ana! Your criollo knife (order #1042) is on its way. Here is the tracking number so you can follow it. Thank you for your purchase! – Cuchillos Raúl",
  },
  safety_tip: {
    es: "Envía solo a la dirección que figura en el pedido #1042 y guarda el comprobante de entrega y el número de seguimiento hasta que Ana lo reciba.",
    en: "Ship only to the address on order #1042 and keep your drop-off receipt and tracking number until Ana receives it.",
  },
};

/** A believable buyer near the owner, for the simulated sale. */
export function demoSale(profile: Profile | null, platform: Sale["platform"]): Sale {
  const inUS = /\b(usa|united states|fl|florida|ny|tx|ca)\b/i.test(profile?.location ?? "");
  // Delivery apps are local: the customer is in the owner's own city.
  if (isDelivery(platform)) {
    const city = profile?.location.split(",")[0]?.trim() || (inUS ? "Miami" : "Montevideo");
    return inUS
      ? { platform, orderNumber: "#1042", buyerName: "Daniel R.", buyerCity: city, buyerCountry: "USA", soldAt: Date.now() }
      : { platform, orderNumber: "#1042", buyerName: "Ana P.", buyerCity: city, buyerCountry: "Uruguay", soldAt: Date.now() };
  }
  // Etsy and eBay buyers are mostly abroad: an order from there ships internationally.
  if (!inUS && (platform === "etsy" || platform === "ebay")) {
    return { platform, orderNumber: "#1042", buyerName: "Emily Carter", buyerCity: "Austin, TX", buyerCountry: "USA", soldAt: Date.now() };
  }
  return inUS
    ? { platform, orderNumber: "#1042", buyerName: "Daniel Ruiz", buyerCity: "Orlando, FL", buyerCountry: "USA", soldAt: Date.now() }
    : { platform, orderNumber: "#1042", buyerName: "Ana Pereira", buyerCity: "Punta del Este", buyerCountry: "Uruguay", soldAt: Date.now() };
}
