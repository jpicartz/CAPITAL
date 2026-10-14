import { isDelivery } from "./platforms";
import { summarize, type PriceComparable, type PriceResearch } from "./pricing";
import type { Understanding } from "./productTypes";
import type { ListingDraft, ShipGuide } from "./schema";
import type { Profile, Sale } from "./types";

/*
  The safety net. If the venue wifi dies or the API errors mid-pitch, the app
  quietly uses these instead and the demo keeps going. Better still: rehearse
  once with the real bag, then "Save last result as backup" in the demo panel
  so the fallback matches the prop exactly.

  The golden listing deliberately has no price, so the "we never guess, we
  ask" moment still happens offline.
*/

export const DEMO_PROFILE: Profile = {
  name: "Lúcia",
  email: "lucia@cuerolucia.uy",
  businessName: "Cuero Lúcia",
  businessType: "Artesanía",
  location: "Montevideo, Uruguay",
  language: "es",
};

/** What the presenter says to match the golden listing. */
export const DEMO_SCRIPT =
  "Es un bolso de cuero que hago yo a mano en mi taller de Montevideo. Es de cuero vacuno con curtido vegetal, color coñac, con correa larga regulable y hebilla de bronce. Mide más o menos treinta por veinticinco centímetros. Tengo tres disponibles.";

/** What the understand step returns for the script above: everything said is known, one thing left to ask. */
export const GOLDEN_UNDERSTANDING: Understanding = {
  productType: "bags",
  itemName: { es: "bolso de cuero", en: "leather bag" },
  known: [
    { field: "material", es: "Cuero vacuno, curtido vegetal", en: "Vegetable-tanned cowhide" },
    { field: "color", es: "Color coñac", en: "Cognac color" },
    { field: "dimensions", es: "Aprox. 30 × 25 cm", en: "Approx. 30 × 25 cm" },
    { field: "strap", es: "Correa larga regulable", en: "Long adjustable strap" },
    { field: "closure", es: "Hebilla de bronce", en: "Bronze buckle" },
    { field: "quantity", es: "3 disponibles", en: "3 available" },
  ],
  questions: [
    {
      field: "interior",
      label: { es: "Interior", en: "Inside" },
      question: { es: "¿Cómo es el bolso por dentro?", en: "What is the bag like inside?" },
      kind: "multi",
      options: [
        { es: "Bolsillo interior", en: "Inside pocket" },
        { es: "Bolsillo con cierre", en: "Zip pocket" },
        { es: "Forro de tela", en: "Fabric lining" },
        { es: "Sin forro", en: "Unlined" },
      ],
      units: [],
      required: false,
    },
  ],
  priceKnown: false,
};

/**
 * The understand step without the internet: the result saved at rehearsal,
 * or the bag's. Offline mode replays one known product from start to finish
 * (questions, listing, prices, shipping), so every step matches the others.
 */
export function offlineUnderstanding(saved?: Understanding): Understanding {
  return saved ?? GOLDEN_UNDERSTANDING;
}

/*
  Price research for the bag, saved from a real search on 2026-10-11 so
  offline mode has something true to show. The screen labels it as a saved
  example with its date: prices move, and these are not live.
*/
const SAVED_ON = Date.UTC(2026, 9, 11, 17, 20);

const SAVED_PRICES: Record<string, { comparables: PriceComparable[]; proposed: number; note: PriceResearch["note"] }> = {
  UYU: {
    comparables: [
      { title: { es: "Cartera Ibiza de cuero marrón, hecha en Uruguay", en: "Ibiza brown leather handbag, made in Uruguay" }, price: 7300, store: "Percibal", url: "https://www.percibal.com/carteras?material=cuero", close: true },
      { title: { es: "Cartera Cocó de cuero suela, hecha en Uruguay", en: "Cocó tan leather handbag, made in Uruguay" }, price: 7200, store: "Percibal", url: "https://www.percibal.com/carteras?material=cuero", close: true },
      { title: { es: "Cartera Gypsy de cuero arena, hecha en Uruguay", en: "Gypsy sand leather handbag, made in Uruguay" }, price: 6950, store: "Percibal", url: "https://www.percibal.com/carteras?material=cuero", close: true },
      { title: { es: "Cartera Jade de cuero blanco y marrón", en: "Jade white and brown leather bag" }, price: 5950, store: "Percibal", url: "https://www.percibal.com/carteras?material=cuero", close: false },
      { title: { es: "Cartera de cuero artesanal", en: "Handmade leather handbag" }, price: 3000, store: "Mercado Libre Uruguay", url: "https://listado.mercadolibre.com.uy/bolsos-artesanales-cuero", close: false },
      { title: { es: "Matera tipo bolso de cuero", en: "Leather mate bag" }, price: 3000, store: "Mercado Libre Uruguay", url: "https://listado.mercadolibre.com.uy/bolsos-artesanales-cuero", close: false },
      { title: { es: "Bolso grande de cuero SEROC", en: "SEROC large leather bag" }, price: 10600, store: "Mercado Libre Uruguay", url: "https://listado.mercadolibre.com.uy/bolsos-artesanales-cuero", close: false },
    ],
    proposed: 7200,
    note: {
      es: "Los precios vienen de Percibal (cuero hecho en Uruguay) y de Mercado Libre Uruguay. Encontré pocos bolsos idénticos al tuyo, así que sugiero un precio cerca de las carteras de cuero locales más parecidas.",
      en: "Prices come from Percibal (leather made in Uruguay) and Mercado Libre Uruguay. I found few bags identical to yours, so the suggestion sits near the most similar local leather pieces.",
    },
  },
  USD: {
    comparables: [
      { title: { es: "Bandolera de cuero curtido vegetal, cosida a mano", en: "Hand-stitched veg-tanned leather crossbody messenger" }, price: 130, store: "Etsy", url: "https://www.etsy.com/market/vegetable_tanned_crossbody", close: true },
      { title: { es: "Bolso cruzado de cuero curtido vegetal con hebilla de bronce", en: "Handmade veg-tanned leather sling with brass buckle" }, price: 78.55, store: "Etsy", url: "https://www.etsy.com/market/vegetable_tanned_leather_crossbody_bag", close: true },
      { title: { es: "Bolso cruzado negro de cuero curtido vegetal", en: "Black veg-tanned leather sling bag" }, price: 89, store: "Etsy", url: "https://www.etsy.com/market/vegetable_tanned_leather_crossbody_bag", close: false },
      { title: { es: "Bolso de hombro de cuero curtido vegetal, hecho a mano", en: "Handmade veg-tan leather shoulder satchel" }, price: 110.55, store: "Etsy", url: "https://www.etsy.com/market/vegetable_tanned_leather_satchel", close: true },
      { title: { es: "Bandolera artesanal de cuero curtido vegetal", en: "Hand-stitched veg-tanned crossbody satchel" }, price: 103, store: "Etsy", url: "https://www.etsy.com/market/vegetable_tanned_leather_satchel", close: true },
      { title: { es: "Bolso Bonnie de cuero italiano color coñac", en: "Bonnie cognac Italian leather satchel" }, price: 342.45, store: "Etsy", url: "https://www.etsy.com/market/vegetable_tanned_leather_satchel", close: false },
      { title: { es: "Bandolera chica de cuero coñac con bolsillo", en: "Small cognac leather crossbody with pocket" }, price: 247.48, store: "Etsy", url: "https://www.etsy.com/listing/769973697/small-cognac-tan-crossbody-leather-bag", close: false },
    ],
    proposed: 105,
    note: {
      es: "Los precios vienen de anuncios de Etsy de bolsos artesanales de cuero curtido vegetal. La sugerencia queda en el centro de los más parecidos en tamaño y estilo.",
      en: "Prices come from Etsy listings for handmade vegetable-tanned leather bags. The suggestion sits in the middle of the most similar bags in size and style.",
    },
  },
};

/**
 * Price research without the internet: what was found at rehearsal if it was
 * in this currency, else the bag's saved search, else nothing (never a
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
  item_name: { es: "bolso de cuero", en: "leather bag" },
  title: {
    es: "Bolso de cuero coñac hecho a mano con correa regulable",
    en: "Handmade Cognac Leather Crossbody Bag, Adjustable Strap",
  },
  description: {
    es: "Hecho a mano en mi taller de Montevideo, este bolso de cuero vacuno con curtido vegetal tiene un cálido tono coñac. Su correa larga y regulable se ajusta a la altura que prefieras, y la hebilla de bronce le da un toque artesanal.\n\n• Cuero vacuno con curtido vegetal\n• Color coñac\n• Correa larga regulable con hebilla de bronce\n• 30 × 25 cm\n\nHay 3 disponibles: escríbeme si quieres el tuyo.",
    en: "Handmade in my Montevideo workshop, this vegetable-tanned cowhide bag comes in a warm cognac tone. The long adjustable strap sets to the length you like, and the bronze buckle adds a handcrafted touch.\n\n• Vegetable-tanned cowhide leather\n• Cognac color\n• Long adjustable strap with bronze buckle\n• 30 × 25 cm (12 × 10 in)\n\n3 available: send me a message if you'd like one.",
  },
  short_pitch: {
    es: "Un bolso de cuero coñac hecho a mano en Montevideo, para usar todos los días.",
    en: "A cognac leather bag handmade in Montevideo, made for everyday use.",
  },
  category: { es: "Carteras y bolsos", en: "Bags & purses" },
  attributes: [
    { key: "material", es: "Cuero vacuno, curtido vegetal", en: "Vegetable-tanned cowhide leather" },
    { key: "color", es: "Coñac", en: "Cognac" },
    { key: "dimensions", es: "Aprox. 30 × 25 cm", en: "Approx. 30 × 25 cm (12 × 10 in)" },
    { key: "condition", es: "Nuevo, hecho a mano", en: "New, handmade" },
    { key: "quantity", es: "3 disponibles", en: "3 available" },
    { key: "style", es: "Bandolera con hebilla de bronce", en: "Crossbody with bronze buckle" },
  ],
  tags_en: [
    "leather bag",
    "handmade bag",
    "crossbody bag",
    "cognac leather",
    "leather purse",
    "shoulder bag",
    "uruguay leather",
    "artisan bag",
    "everyday bag",
    "brown leather bag",
    "vegetable tanned",
    "made in uruguay",
    "gift for her",
  ],
  tags_es: [
    "bolso de cuero",
    "cartera de cuero",
    "bandolera",
    "hecho a mano",
    "cuero uruguayo",
    "bolso artesanal",
    "cartera coñac",
    "regalo",
  ],
  price: { amount: null, currency: null },
  missing: [
    {
      field: "price",
      question: {
        es: "¿Cuánto quieres cobrar por este bolso?",
        en: "How much do you want to charge for this bag?",
      },
    },
  ],
  readback: {
    es: "Tu anuncio dice: bolso de cuero coñac hecho a mano, con correa regulable y hebilla de bronce, de unos treinta por veinticinco centímetros, y tienes tres disponibles. Solo falta una cosa: el precio. ¿Cuánto quieres cobrar?",
    en: "Your listing says: a handmade cognac leather bag with an adjustable strap and a brass buckle, about thirty by twenty-five centimeters, and you have three available. Just one thing is missing: the price. How much do you want to charge?",
  },
  photo_tip: {
    es: "Suma una foto con el bolso abierto y una regla al lado: los compradores quieren ver el tamaño y el interior.",
    en: "Add a photo with the bag open and a ruler beside it: buyers want to see the size and the inside.",
  },
};

export const GOLDEN_GUIDE: ShipGuide = {
  steps: [
    {
      kind: "pack",
      title: { es: "Protege el bolso", en: "Protect the bag" },
      detail: {
        es: "El cuero se marca con roces. Envuélvelo y elige una caja un poco más grande, para rellenar los costados y que no se mueva.",
        en: "Leather scuffs easily. Wrap it, and pick a box a little bigger than the bag so you can fill the sides and it can't move.",
      },
      checklist: [
        { es: "Rellena el bolso con papel para que mantenga la forma", en: "Stuff the bag with paper so it keeps its shape" },
        { es: "Envuélvelo en papel o en una bolsa de tela", en: "Wrap it in paper or a cloth bag" },
        { es: "Rellena los costados de la caja: nada debe moverse", en: "Fill the sides of the box so nothing moves" },
        { es: "Cierra con cinta de embalar ancha, no cinta de papel", en: "Seal with wide packing tape, not masking tape" },
      ],
      source_ids: ["general-packing"],
    },
    {
      kind: "measure",
      title: { es: "Pesa y mide la caja", en: "Weigh and measure the box" },
      detail: {
        es: "La empresa de envíos cobra según el peso y el tamaño de la caja cerrada. Con medidas correctas no hay sorpresas.",
        en: "The carrier charges by the weight and size of the closed box. Accurate numbers mean no surprises.",
      },
      checklist: [
        { es: "Pesa la caja cerrada (una balanza de cocina sirve)", en: "Weigh the closed box (a kitchen scale works)" },
        { es: "Mide largo, ancho y alto en centímetros", en: "Measure length, width and height in cm" },
        { es: "Anota los números", en: "Write the numbers down" },
      ],
      source_ids: ["shopify-labels"],
    },
    {
      kind: "label",
      title: { es: "Consigue la etiqueta", en: "Get the shipping label" },
      detail: {
        es: "Shopify vende etiquetas solo en algunos países, y Uruguay no está entre ellos. Por eso pagas el envío con una empresa local y guardas el número de seguimiento.",
        en: "Shopify only sells labels in some countries, and Uruguay isn't one of them. So you pay a local carrier for the shipment and keep the tracking number.",
      },
      checklist: [
        { es: "Elige una empresa de envíos", en: "Choose a carrier" },
        { es: "Copia la dirección del comprador desde el pedido", en: "Copy the buyer's address from the order" },
        { es: "Pon tu dirección como remitente", en: "Add your address as the sender" },
      ],
      source_ids: ["shopify-labels"],
    },
    {
      kind: "dropoff",
      title: { es: "Lleva el paquete", en: "Drop off the package" },
      detail: {
        es: "Llévalo a la sucursal de la empresa que elegiste y pide el comprobante con el número de seguimiento.",
        en: "Take it to the carrier's branch and ask for the receipt with the tracking number.",
      },
      checklist: [
        { es: "Lleva la caja y la dirección", en: "Bring the box and the address" },
        { es: "Guarda el comprobante", en: "Keep the receipt" },
        { es: "Saca una foto del número de seguimiento", en: "Take a photo of the tracking number" },
      ],
      source_ids: ["shopify-fulfill"],
    },
    {
      kind: "message",
      title: { es: "Avísale al comprador", en: "Tell the buyer" },
      detail: {
        es: "Un mensaje corto y amable genera confianza y buenas reseñas. Ya te lo dejamos escrito.",
        en: "A short, friendly message builds trust and good reviews. We drafted it for you.",
      },
      checklist: [
        { es: "Copia el mensaje", en: "Copy the message" },
        { es: "Agrega el número de seguimiento", en: "Add the tracking number" },
      ],
      source_ids: ["shopify-fulfill"],
    },
    {
      kind: "confirm",
      title: { es: "Márcalo como enviado en Shopify", en: "Mark it shipped in Shopify" },
      detail: {
        es: "En Pedidos, abre el pedido y toca «Marcar como preparado» (Mark as fulfilled). Escribe el número de seguimiento y deja activada la notificación al cliente.",
        en: "In Orders, open the order and click Mark as fulfilled. Enter the tracking number and keep Send a notification to the customer turned on.",
      },
      checklist: [
        { es: "Abre el pedido en Shopify", en: "Open the order in Shopify" },
        { es: "Escribe el número de seguimiento", en: "Enter the tracking number" },
        { es: "Confirma con la notificación activada", en: "Confirm with the notification on" },
      ],
      source_ids: ["shopify-fulfill"],
    },
  ],
  buyer_message: {
    es: "¡Hola, Ana! Tu bolso ya va en camino a Punta del Este. Lo envolví con mucho cuidado. Te paso el número de seguimiento enseguida. ¡Gracias por tu compra! — Lúcia, Cuero Lúcia",
    en: "Hi Ana! Your bag is on its way to Punta del Este. I wrapped it carefully. I'll send you the tracking number shortly. Thank you for your order! — Lúcia, Cuero Lúcia",
  },
  safety_tip: {
    es: "Envía solo a la dirección que figura en el pedido. Si alguien te pide cambiarla por mensaje, confírmalo primero en la tienda.",
    en: "Only ship to the address on the order. If someone asks you by message to change it, confirm it in the store first.",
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
