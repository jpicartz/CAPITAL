"use client";

import { setState, useAppState } from "./store";
import type { Lang } from "./types";

/*
  Every screen exists in Spanish and English. The owner sees their own
  language; the presenter can flip to English for the judges with one tap.
*/

const en = {
  back: "Back",
  next: "Next",
  continue: "Continue",
  done: "Done",
  listen: "Listen",
  stop: "Stop",
  copy: "Copy",
  copied: "Copied",
  cancel: "Cancel",

  tagline: "Speak about what you sell. We help the world find it.",
  welcomeSub: "Take a photo. Describe it in your own words. We turn it into a listing for every marketplace.",
  getStarted: "Get started",
  continueAs: "Continue as {name}",

  obStep: "Step {n} of 3",
  obYouTitle: "Let's meet you",
  obYouSub: "You only do this once. Tap the microphone and say it, or type it.",
  obName: "Your name",
  obEmail: "Email",
  obBizTitle: "Your business",
  obBizName: "Business name",
  obBizType: "What do you sell?",
  obWhereTitle: "Where you work",
  obLocation: "City and country",
  obLanguage: "Your language",
  obPhase2: "Pilot",
  obFinish: "Create my profile",
  obUseDemo: "Use demo profile",
  bizHandmade: "Handmade",
  bizClothing: "Clothing",
  bizFood: "Food",
  bizVintage: "Vintage",
  bizServices: "Services",
  bizOther: "Other",

  hello: "Hi, {name}",
  sellCta: "Sell something",
  sellCtaSub: "Photo + your voice → a ready listing",
  storesTitle: "Your stores",
  storesSub: "Tap one to sell there",
  connected: "Connected",
  guidedSetup: "Guided",
  itemsTitle: "Your products",
  itemsEmpty: "Nothing yet. Your first listing takes about two minutes.",
  tipTitle: "Growth tip",
  tipDefault: "Photos taken near a window, on a plain background, get more clicks.",

  photoTitle: "Show us what you sell",
  photoSub: "One clear photo is enough.",
  takePhoto: "Take a photo",
  retake: "Retake",
  usePhoto: "Use this photo",
  sellingOn: "Selling on {platform}",

  speakTitle: "Tell us about it",
  speakSub: "Talk like you would to a customer: what it is, what it's made of, the size, the price.",
  tapToTalk: "Tap to talk",
  tapToStop: "Tap when you're done",
  listening: "Listening…",
  noSpeech: "Voice input isn't available in this browser. Type below, or use your keyboard's microphone.",
  typeHere: "Or type here…",
  buildListing: "Build my listing",

  building: "Building your listing",
  buildListen: "Understanding what you said",
  buildLook: "Looking at your photo",
  buildWrite: "Writing your listing",
  buildTranslate: "Translating for buyers abroad",
  buildCheck: "Checking what's missing",
  usedBackup: "Used the saved result (offline mode).",

  reviewTitle: "Here's your listing",
  reviewSub: "Nothing is posted until you say so.",
  missingTitle: "One thing is missing",
  missingWhy: "We never guess this for you.",
  answerVoice: "Answer with your voice",
  answerType: "Type the answer",
  skip: "Skip",
  questionOf: "{n} of {total}",
  save: "Save",
  price: "Price",
  priceMissing: "Not set",
  details: "Details",
  tags: "Search tags",
  readback: "Hear it read back",
  looksGood: "Looks good",
  fixFirst: "Answer the question above first",

  whereTitle: "Where do you want to sell it?",
  whereSub: "Same listing, adapted to each store. Pick as many as you want.",
  publishN: "Post to {n} stores",
  publish1: "Post to 1 store",
  posting: "Creating your drafts…",
  listingLang: "Listing language: {lang}",
  langEs: "Spanish",
  langEn: "English",
  langNoteGlobal: "{lang} for this store's global buyers",

  status_guided: "Ready to post",
  status_listed: "Listed",
  status_sold: "Sold!",
  status_shipped: "Shipped",
  demoNote: "Simulated for the demo",
  addStores: "Add more stores",
  finishPosting: "Finish posting",
  shipNow: "Ship it",
  preview: "Preview",
  hidePreview: "Hide",
  posted: "Posted",

  deviceQ: "Where will you finish this?",
  deviceSub: "{platform} doesn't let apps post for you, so we'll guide you step by step.",
  thisPhone: "On this phone",
  thisPhoneSub: "Copy each field, paste it in {platform}",
  otherDevice: "On another device",
  otherDeviceSub: "Scan a code on a computer, like at the library",
  later: "Later",
  laterSub: "Save it on your home screen",
  scanTitle: "Scan this on the other device",
  scanSub: "It carries only the listing text, never passwords.",
  copyProgress: "{n} of {total} copied",
  openPlatform: "Open {platform}",
  markPosted: "I posted it",
  pasteInto: "Copy this, then paste it where it says “{label}”.",

  soldTitle: "You sold your {item}!",
  soldSub: "{platform} · Order {order} · {city}",
  soldCta: "See how to ship it",

  shipTitle: "Ship your order",
  shipFor: "Order {order} for {buyer}, {city}",
  stepOf: "Step {n} of {total}",
  preparing: "Preparing your shipping steps…",
  source: "Source",
  labelPick: "Pick a shipping option",
  labelDemo: "Demo rates, not real prices",
  buyLabel: "Buy label (demo)",
  labelBought: "Label ready to print",
  messageBuyer: "Message for your buyer",
  markShipped: "Mark as shipped",
  shippedTitle: "On its way!",
  shippedSub: "Your buyer has been told. Nice work.",
  backHome: "Back home",
  safety: "Stay safe",

  demoPanel: "Demo panel",
  demoMode: "Offline demo mode",
  demoModeSub: "Use saved results, no internet needed",
  simulateSale: "Simulate a sale",
  simulateSaleNone: "Post an item first",
  saveBackup: "Save last result as backup",
  backupSaved: "Saved",
  loadDemo: "Load demo profile",
  resetAll: "Reset everything",
  close: "Close",
};

type Key = keyof typeof en;

const es: Record<Key, string> = {
  back: "Atrás",
  next: "Siguiente",
  continue: "Continuar",
  done: "Listo",
  listen: "Escuchar",
  stop: "Detener",
  copy: "Copiar",
  copied: "Copiado",
  cancel: "Cancelar",

  tagline: "Habla de lo que vendes. Nosotros ayudamos a que el mundo lo encuentre.",
  welcomeSub: "Saca una foto. Descríbelo con tus palabras. Lo convertimos en un anuncio para cada tienda online.",
  getStarted: "Empezar",
  continueAs: "Continuar como {name}",

  obStep: "Paso {n} de 3",
  obYouTitle: "Conozcámonos",
  obYouSub: "Esto se hace una sola vez. Toca el micrófono y dilo, o escríbelo.",
  obName: "Tu nombre",
  obEmail: "Correo electrónico",
  obBizTitle: "Tu negocio",
  obBizName: "Nombre del negocio",
  obBizType: "¿Qué vendes?",
  obWhereTitle: "Dónde trabajas",
  obLocation: "Ciudad y país",
  obLanguage: "Tu idioma",
  obPhase2: "Piloto",
  obFinish: "Crear mi perfil",
  obUseDemo: "Usar perfil de demo",
  bizHandmade: "Artesanía",
  bizClothing: "Ropa",
  bizFood: "Comida",
  bizVintage: "Vintage",
  bizServices: "Servicios",
  bizOther: "Otro",

  hello: "Hola, {name}",
  sellCta: "Vender algo",
  sellCtaSub: "Foto + tu voz → un anuncio listo",
  storesTitle: "Tus tiendas",
  storesSub: "Toca una para vender ahí",
  connected: "Conectada",
  guidedSetup: "Guiada",
  itemsTitle: "Tus productos",
  itemsEmpty: "Todavía nada. Tu primer anuncio lleva unos dos minutos.",
  tipTitle: "Consejo",
  tipDefault: "Las fotos sacadas cerca de una ventana, con fondo liso, reciben más visitas.",

  photoTitle: "Muéstranos lo que vendes",
  photoSub: "Con una foto clara alcanza.",
  takePhoto: "Sacar una foto",
  retake: "Repetir",
  usePhoto: "Usar esta foto",
  sellingOn: "Vendiendo en {platform}",

  speakTitle: "Cuéntanos sobre él",
  speakSub: "Habla como le hablarías a un cliente: qué es, de qué está hecho, el tamaño, el precio.",
  tapToTalk: "Toca para hablar",
  tapToStop: "Toca cuando termines",
  listening: "Escuchando…",
  noSpeech: "Este navegador no permite dictado. Escribe abajo o usa el micrófono del teclado.",
  typeHere: "O escribe aquí…",
  buildListing: "Crear mi anuncio",

  building: "Creando tu anuncio",
  buildListen: "Entendiendo lo que dijiste",
  buildLook: "Mirando tu foto",
  buildWrite: "Escribiendo tu anuncio",
  buildTranslate: "Traduciendo para compradores de afuera",
  buildCheck: "Revisando qué falta",
  usedBackup: "Se usó el resultado guardado (modo sin conexión).",

  reviewTitle: "Este es tu anuncio",
  reviewSub: "No se publica nada hasta que tú lo digas.",
  missingTitle: "Falta un dato",
  missingWhy: "Esto nunca lo adivinamos por ti.",
  answerVoice: "Responder con tu voz",
  answerType: "Escribir la respuesta",
  skip: "Saltar",
  questionOf: "{n} de {total}",
  save: "Guardar",
  price: "Precio",
  priceMissing: "Sin definir",
  details: "Detalles",
  tags: "Palabras de búsqueda",
  readback: "Escucharlo en voz alta",
  looksGood: "Está bien así",
  fixFirst: "Primero responde la pregunta de arriba",

  whereTitle: "¿Dónde lo quieres vender?",
  whereSub: "El mismo anuncio, adaptado a cada tienda. Elige las que quieras.",
  publishN: "Publicar en {n} tiendas",
  publish1: "Publicar en 1 tienda",
  posting: "Creando tus borradores…",
  listingLang: "Idioma del anuncio: {lang}",
  langEs: "español",
  langEn: "inglés",
  langNoteGlobal: "En {lang} para los compradores de todo el mundo",

  status_guided: "Listo para publicar",
  status_listed: "Publicado",
  status_sold: "¡Vendido!",
  status_shipped: "Enviado",
  demoNote: "Simulado para la demo",
  addStores: "Agregar más tiendas",
  finishPosting: "Terminar de publicar",
  shipNow: "Enviarlo",
  preview: "Ver anuncio",
  hidePreview: "Ocultar",
  posted: "Publicado",

  deviceQ: "¿Dónde vas a terminar esto?",
  deviceSub: "{platform} no deja que las apps publiquen por ti, así que te guiamos paso a paso.",
  thisPhone: "En este teléfono",
  thisPhoneSub: "Copia cada campo y pégalo en {platform}",
  otherDevice: "En otro dispositivo",
  otherDeviceSub: "Escanea un código en una computadora, como en la biblioteca",
  later: "Más tarde",
  laterSub: "Queda guardado en tu inicio",
  scanTitle: "Escanea esto en el otro dispositivo",
  scanSub: "Solo lleva el texto del anuncio, nunca contraseñas.",
  copyProgress: "{n} de {total} copiados",
  openPlatform: "Abrir {platform}",
  markPosted: "Ya lo publiqué",
  pasteInto: "Copia esto y pégalo donde dice “{label}”.",

  soldTitle: "¡Vendiste tu {item}!",
  soldSub: "{platform} · Pedido {order} · {city}",
  soldCta: "Ver cómo enviarlo",

  shipTitle: "Envía tu pedido",
  shipFor: "Pedido {order} para {buyer}, {city}",
  stepOf: "Paso {n} de {total}",
  preparing: "Preparando tus pasos de envío…",
  source: "Fuente",
  labelPick: "Elige una opción de envío",
  labelDemo: "Tarifas de demo, no son precios reales",
  buyLabel: "Comprar etiqueta (demo)",
  labelBought: "Etiqueta lista para imprimir",
  messageBuyer: "Mensaje para tu comprador",
  markShipped: "Marcar como enviado",
  shippedTitle: "¡Ya va en camino!",
  shippedSub: "Tu comprador ya fue avisado. Buen trabajo.",
  backHome: "Volver al inicio",
  safety: "Cuídate",

  demoPanel: "Panel de demo",
  demoMode: "Modo demo sin conexión",
  demoModeSub: "Usa resultados guardados, sin internet",
  simulateSale: "Simular una venta",
  simulateSaleNone: "Primero publica algo",
  saveBackup: "Guardar último resultado como respaldo",
  backupSaved: "Guardado",
  loadDemo: "Cargar perfil de demo",
  resetAll: "Borrar todo",
  close: "Cerrar",
};

const DICT: Record<Lang, Record<Key, string>> = { en, es };

export type T = (key: Key, vars?: Record<string, string | number>) => string;

export function translate(lang: Lang, key: Key, vars?: Record<string, string | number>): string {
  let text = DICT[lang][key];
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

export function useLang(): Lang {
  return useAppState((s) => s.uiLang);
}

export function useT(): T {
  const lang = useLang();
  return (key, vars) => translate(lang, key, vars);
}

/** "Handmade leather bag" -> "handmade leather bag", for use mid-sentence. */
export function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

export function setUiLang(lang: Lang) {
  setState((s) => ({ ...s, uiLang: lang }));
}
