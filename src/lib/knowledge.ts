import type { PlatformId } from "./types";

/*
  The fulfillment guide's reference shelf. Each entry is a short summary, in
  our own words, of one official seller-help article, with its URL so every
  step in the app can show where it came from.

  This is grounding, not training: the relevant entries are placed in the
  prompt, and the model may only cite IDs that exist here (the server drops
  any other ID).

  Gathered 2026-10-03. Etsy, Whatnot and Mercado Libre block automated reads,
  so those summaries come from the help-center pages as indexed by search.
  Re-check before the pitch if a judge is likely to click through.
*/

export interface Article {
  id: string;
  platform: PlatformId | "general";
  title: string;
  url: string;
  summary: string;
}

export const ARTICLES: Article[] = [
  {
    id: "general-packing",
    platform: "general",
    title: "eBay: Packing your sold items",
    url: "https://www.ebay.com/help/selling/posting-items/labels-packaging-tips/packing-sold-items?id=4156",
    summary:
      "Use a box slightly larger than the item so it can be cushioned on every side with bubble wrap, paper or foam, and nothing moves inside. Seal with packing tape at least 2 inches (5 cm) wide and reinforce the seams; never use masking tape, string or twine. Put the delivery address and a return address on the outside and cover any old labels on a reused box. The seller is responsible for the item arriving safely.",
  },
  {
    id: "shopify-labels",
    platform: "shopify",
    title: "Shopify Help Center: Buying shipping labels",
    url: "https://help.shopify.com/en/manual/fulfillment/fulfilling-orders/shipping-labels/buying-labels/buying-labels",
    summary:
      "In Orders, open the unfulfilled order and click Create shipping label, pick or create the package and confirm the weight, choose the shipping service and date, then Buy shipping label and print it. Set a default package first so rates are accurate. Shopify sells labels only for stores in the US, Canada, Australia, the UK and some EU countries (France, Germany, Italy, Netherlands, Poland, Spain). Stores elsewhere, such as Uruguay, buy postage from a local carrier instead.",
  },
  {
    id: "shopify-fulfill",
    platform: "shopify",
    title: "Shopify Help Center: Fulfilling a single order",
    url: "https://help.shopify.com/en/manual/fulfillment/fulfilling-orders/single-fulfillment",
    summary:
      "When the package is ready, open the order in Orders and click Mark as fulfilled. Enter the tracking number from your carrier, choose the carrier if it isn't detected, keep Send a notification to the customer selected, and confirm. Tracking can also be added later from the Fulfilled section with Add tracking.",
  },
  {
    id: "facebook-shipping",
    platform: "facebook",
    title: "Facebook Help Center: About shipping on Marketplace",
    url: "https://www.facebook.com/help/796066857221106",
    summary:
      "Marketplace shipping covers buyers and sellers across the continental United States, and not every seller has it. The seller ships directly to the buyer, and eligible purchases are covered by Purchase Protection. The article describes no shipping outside the continental US, so sellers elsewhere sell for local pickup.",
  },
  {
    id: "facebook-mark-shipped",
    platform: "facebook",
    title: "Meta Business Help: Shipping orders in Commerce Manager",
    url: "https://www.facebook.com/business/help/211403042968780",
    summary:
      "Ship within 3 business days and give the buyer tracking. Either buy a prepaid label from Facebook (US carriers; the cost comes out of your payout), which marks the order shipped automatically, or choose Mark as shipped and enter the carrier and tracking number yourself. Facebook then notifies the buyer.",
  },
  {
    id: "etsy-labels",
    platform: "etsy",
    title: "Etsy Help: How to purchase shipping labels on Etsy",
    url: "https://help.etsy.com/hc/en-us/articles/360001967188-How-to-Purchase-Shipping-Labels-on-Etsy",
    summary:
      "Sellers in the US, Canada and the UK can buy labels on Etsy.com (not in the Etsy Seller app): in Orders, select Get labels on the order, enter the package type, weight and dimensions, and pick a delivery service. Using an Etsy label moves the order to Completed and tells the buyer it shipped.",
  },
  {
    id: "etsy-tracking",
    platform: "etsy",
    title: "Etsy Help: How to add tracking and complete an order",
    url: "https://help.etsy.com/hc/en-us/articles/115015774228-How-to-Add-Tracking-and-Complete-an-Order",
    summary:
      "Sellers who ship with their own carrier complete the order themselves and add the tracking number, so the buyer can follow the package and the order counts as shipped on time.",
  },
  {
    id: "ebay-labels",
    platform: "ebay",
    title: "eBay Help: Printing and canceling shipping labels",
    url: "https://www.ebay.com/help/selling/shipping-items/labels-packaging-tips/buying-printing-shipping-labels?id=4157",
    summary:
      "Go to My eBay, then Orders, and select Purchase shipping label next to the sold item. Labels can be printed, reprinted or canceled from there.",
  },
  {
    id: "ebay-tracking",
    platform: "ebay",
    title: "eBay Help: Tracking items you've sold",
    url: "https://www.ebay.com/help/selling/shipping-items/tracking-items-youve-sold?id=4088",
    summary:
      "If you ship without an eBay label, add the tracking number and carrier to the order in Seller Hub or My eBay. Uploading tracking within your handling time protects you if the buyer says the item never arrived.",
  },
  {
    id: "mercadolibre-agencias",
    platform: "mercadolibre",
    title: "Mercado Libre Uruguay: Cómo enviar por las agencias",
    url: "https://vendedores.mercadolibre.com.uy/nota/aprende-como-enviar-por-las-agencias-de-mercado-libre",
    summary:
      "Cada venta genera una etiqueta que hay que imprimir y pegar en el paquete. El paquete no va al correo común: se lleva a una agencia de Mercado Libre (comercios como librerías o tiendas). La etiqueta indica la fecha y hora límite de despacho; algunas ventas se despachan el mismo día y otras al día siguiente, así que conviene despachar el mismo día de la venta.",
  },
  {
    id: "whatnot-labels",
    platform: "whatnot",
    title: "Whatnot Help: Generate and print shipping labels",
    url: "https://help.whatnot.com/hc/en-us/articles/39141311489421-Generate-and-print-shipping-labels",
    summary:
      "Shipping is charged to the buyer at checkout, so the label is prepaid. On whatnot.com open Shipments, filter by Needs Label, select the shipment, click Generate Label, then Print Shipping Label. Check that the weight and dimensions match the real package before you print.",
  },
  {
    id: "ubereats-prepare",
    platform: "ubereats",
    title: "Uber Eats Merchant Academy: Accepting orders",
    url: "https://merchants.ubereats.com/us/en/academy/orders/",
    summary:
      "While preparing an order, make sure all items are there and any customizations or allergies are accounted for. When it's done, tap Ready for pickup: that alerts the delivery person and the customer that the order is ready.",
  },
  {
    id: "ubereats-orders-app",
    platform: "ubereats",
    title: "Uber Eats Help: Uber Eats Orders user guide",
    url: "https://help.uber.com/en/merchants-and-restaurants/article/uber-eats-orders-user-guide?nodeId=cf66954d-a1c7-4148-a011-3c2bee00a6ad",
    summary:
      "In the Uber Eats Orders app, pressing Confirm on a new order moves it to the In Progress tab. Orders in the Ready for Pickup tab are waiting for pickup. Past orders and their statuses are kept in the order history.",
  },
  {
    id: "doordash-tablet",
    platform: "doordash",
    title: "DoorDash Merchant Help: Managing orders on the DoorDash tablet",
    url: "https://help.doordash.com/en-us/merchants/article/tablet-order-manager-overview",
    summary:
      "Tap the incoming order and Confirm it as soon as possible (or turn on auto-confirm). When it's ready, tap Ready for pickup: it notifies the assigned Dasher and helps reduce wait times. When the Dasher is about five minutes away, the tablet shows a full-screen notification and plays an audio alert if enabled.",
  },
  /*
    Delivery articles verified by direct fetch on 2026-10-05; search summaries
    attributed handoff tips to DoorDash pages that don't contain them, so
    those were left out.
  */
  {
    id: "whatnot-ship",
    platform: "whatnot",
    title: "Whatnot Help: Shipping checklist for new sellers",
    url: "https://help.whatnot.com/hc/en-us/articles/46378549044109-Shipping-checklist-for-new-sellers",
    summary:
      "Ship every order within 2 business days of the sale. You need a printer (letter-size or a 4x6 thermal printer), boxes or mailers, padding, tape and a scale. An order only counts as shipped when the carrier scans it at drop-off, not when the label is created.",
  },
];

/** A store's own articles, plus the general packing guide for stores that ship parcels. */
export function articlesFor(platform: PlatformId, delivery = false): Article[] {
  return ARTICLES.filter((a) => a.platform === platform || (!delivery && a.platform === "general"));
}

export function articleById(id: string): Article | undefined {
  return ARTICLES.find((a) => a.id === id);
}

/*
  The articles' names as the owner reads them. The pages themselves are in
  their own language (most in English, Mercado Libre's in Spanish); the link
  text follows the screen.
*/
const TITLES_ES: Record<string, string> = {
  "general-packing": "eBay: Cómo empacar lo que vendiste",
  "shopify-labels": "Ayuda de Shopify: Comprar etiquetas de envío",
  "shopify-fulfill": "Ayuda de Shopify: Preparar un pedido",
  "facebook-shipping": "Ayuda de Facebook: Envíos en Marketplace",
  "facebook-mark-shipped": "Ayuda de Meta para empresas: Enviar pedidos",
  "etsy-labels": "Ayuda de Etsy: Comprar etiquetas de envío",
  "etsy-tracking": "Ayuda de Etsy: Agregar el seguimiento y completar el pedido",
  "ebay-labels": "Ayuda de eBay: Imprimir y cancelar etiquetas",
  "ebay-tracking": "Ayuda de eBay: Seguimiento de lo que vendiste",
  "mercadolibre-agencias": "Mercado Libre Uruguay: Cómo enviar por las agencias",
  "whatnot-labels": "Ayuda de Whatnot: Crear e imprimir etiquetas",
  "ubereats-prepare": "Uber Eats Merchant Academy: Aceptar pedidos",
  "ubereats-orders-app": "Ayuda de Uber Eats: Guía de la app Orders",
  "doordash-tablet": "Ayuda de DoorDash: Pedidos en la tablet",
  "whatnot-ship": "Ayuda de Whatnot: Lista para enviar, para vendedores nuevos",
};

const TITLES_EN: Record<string, string> = {
  "mercadolibre-agencias": "Mercado Libre Uruguay: Shipping through drop-off points",
};

/** An article's name in the screen's language. */
export function articleTitle(article: Article, lang: "es" | "en"): string {
  return (lang === "es" ? TITLES_ES[article.id] : TITLES_EN[article.id]) ?? article.title;
}
