import type { ListingDraft } from "./schema";
import type { Listing, PlatformId } from "./types";

/*
  Four products the demo account already has posted, so Products and
  Resultados aren't empty when the presenter logs in.

  They follow the pitch deck's bladesmith in Uruguay. They are samples,
  flagged `sample`, written by hand in the same shape the AI produces, with
  prices inside the range a live search of Mercado Libre Uruguay showed for
  handmade criollo knives on 2026-10-14 (about $U 3,800 to $U 8,000). The
  pictures are simple drawings, not photos: swap in photos of the maker's
  real work when the team has them. Created dates are set back from the
  moment the demo account is loaded, which is what gives them a history.
*/

const DAY = 86_400_000;

const BG = "#d8d3cb";
const svg = (body: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800"><rect width="800" height="800" fill="${BG}"/><rect y="560" width="800" height="240" fill="#cbc5bb"/>${body}</svg>`,
  )}`;

const PICTURES = {
  chef: svg(
    `<g transform="rotate(-8 400 420)">` +
      `<path d="M90 430 Q330 300 560 380 L560 452 L90 452 Z" fill="#c4c8ce"/>` +
      `<path d="M120 438 Q330 330 552 392" fill="none" stroke="#9aa0a8" stroke-width="3"/>` +
      `<rect x="556" y="372" width="230" height="78" rx="22" fill="#26262b"/>` +
      [610, 680, 750].map((x) => `<circle cx="${x}" cy="411" r="8" fill="#c9a24a"/>`).join("") +
      `</g>`,
  ),
  sheath: svg(
    `<path d="M300 170 L500 170 L500 520 Q500 640 400 690 Q300 640 300 520 Z" fill="#7a4524"/>` +
      `<path d="M322 192 L478 192 L478 518 Q478 618 400 664 Q322 618 322 518 Z" fill="none" stroke="#d9b48a" stroke-width="5" stroke-dasharray="14 11"/>` +
      `<rect x="280" y="150" width="240" height="60" rx="10" fill="#66381c"/>` +
      `<rect x="370" y="210" width="60" height="120" rx="8" fill="#5a3118"/>`,
  ),
  verijero: svg(
    `<g transform="rotate(10 400 400)">` +
      `<path d="M160 410 Q330 340 470 392 L470 438 L160 438 Z" fill="#c9ccd1"/>` +
      `<path d="M466 384 C520 370 560 372 640 386 C700 398 720 420 700 440 C640 456 560 452 466 444 Z" fill="#cdb894"/>` +
      `<path d="M500 400 Q560 396 640 410 M520 428 Q590 424 660 430" fill="none" stroke="#a48d68" stroke-width="5"/>` +
      `</g>`,
  ),
  hatchet: svg(
    `<g transform="rotate(-18 400 400)">` +
      `<rect x="370" y="250" width="44" height="430" rx="18" fill="#8a5a33"/>` +
      `<path d="M300 200 L470 200 L470 300 L300 330 Q250 270 300 200 Z" fill="#3c3f45"/>` +
      `<path d="M300 210 Q262 266 304 322" fill="none" stroke="#a7acb4" stroke-width="10"/>` +
      `</g>`,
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
    id: "demo-chef",
    daysAgo: 33,
    photo: PICTURES.chef,
    stores: ["shopify", "etsy", "facebook"],
    draft: {
      item_name: { es: "cuchillo de chef", en: "chef's knife" },
      title: {
        es: "Cuchillo de chef forjado a mano, hoja de 20 cm",
        en: "Hand-Forged Chef's Knife, 20 cm Blade",
      },
      description: {
        es: "Forjado a mano en mi taller de Montevideo, con hoja de acero al carbono de 20 cm y mango negro con remaches de bronce.\n\nCada uno sale de mi forja, hecho pieza por pieza.\n\n• Acero al carbono\n• Hoja de 20 cm\n• Mango negro con remaches de bronce\n• Forjado a mano\n\nEscríbeme si tienes alguna pregunta.",
        en: "Forged by hand in my Montevideo workshop, with a 20 cm carbon steel blade and a black handle with bronze rivets.\n\nEach one comes out of my forge, made one piece at a time.\n\n• Carbon steel\n• 20 cm blade (8 in)\n• Black handle with bronze rivets\n• Hand-forged\n\nSend me a message with any questions.",
      },
      short_pitch: {
        es: "Un cuchillo de chef forjado a mano, con hoja de acero al carbono de 20 cm.",
        en: "A hand-forged chef's knife with a 20 cm carbon steel blade.",
      },
      category: { es: "Cuchillos y herramientas", en: "Knives & tools" },
      attributes: [
        { key: "material", es: "Acero al carbono", en: "Carbon steel" },
        { key: "dimensions", es: "Hoja de 20 cm", en: "20 cm blade (8 in)" },
        { key: "handle", es: "Mango negro con remaches de bronce", en: "Black handle with bronze rivets" },
        { key: "handmade", es: "Forjado a mano", en: "Hand-forged" },
      ],
      tags_en: ["chef knife", "hand forged knife", "carbon steel knife", "kitchen knife", "handmade knife", "made in uruguay"],
      tags_es: ["cuchillo de chef", "cuchillo forjado", "acero al carbono", "cuchillo de cocina", "hecho a mano"],
      price: { amount: 7900, currency: "UYU" },
      missing: [],
      readback: {
        es: "Tu anuncio dice: cuchillo de chef forjado a mano, con hoja de acero al carbono de veinte centímetros. El precio es siete mil novecientos pesos.",
        en: "Your listing says: a hand-forged chef's knife with a twenty-centimeter carbon steel blade. The price is seven thousand nine hundred pesos.",
      },
      photo_tip: {
        es: "Muestra el cuchillo sobre una tabla de madera, con el filo de perfil.",
        en: "Show the knife on a wooden board, with the edge in profile.",
      },
    },
  },
  {
    id: "demo-sheath",
    daysAgo: 26,
    photo: PICTURES.sheath,
    stores: ["shopify", "facebook"],
    draft: {
      item_name: { es: "funda de cuero", en: "leather sheath" },
      title: {
        es: "Funda de cuero para cuchillo, cosida a mano",
        en: "Hand-Stitched Leather Knife Sheath",
      },
      description: {
        es: "Cuero vacuno marrón, cortado y cosido a mano, con pasador para el cinturón.\n\nPara cuchillos de hoja de hasta 15 cm.\n\n• Cuero vacuno\n• Cosida a mano\n• Pasador para cinturón\n• Para hojas de hasta 15 cm\n\nEscríbeme si necesitas otra medida.",
        en: "Brown cowhide, cut and stitched by hand, with a belt loop.\n\nFits knives with blades up to 15 cm.\n\n• Cowhide leather\n• Hand-stitched\n• Belt loop\n• For blades up to 15 cm (6 in)\n\nSend me a message if you need another size.",
      },
      short_pitch: {
        es: "Una funda de cuero cosida a mano, con pasador para el cinturón.",
        en: "A hand-stitched leather sheath with a belt loop.",
      },
      category: { es: "Cuchillos y herramientas", en: "Knives & tools" },
      attributes: [
        { key: "material", es: "Cuero vacuno", en: "Cowhide leather" },
        { key: "dimensions", es: "Para hojas de hasta 15 cm", en: "For blades up to 15 cm (6 in)" },
        { key: "handmade", es: "Cosida a mano", en: "Hand-stitched" },
      ],
      tags_en: ["knife sheath", "leather sheath", "handmade sheath", "belt sheath", "made in uruguay"],
      tags_es: ["funda de cuero", "funda para cuchillo", "hecho a mano", "cuero vacuno"],
      price: { amount: 1400, currency: "UYU" },
      missing: [],
      readback: {
        es: "Tu anuncio dice: funda de cuero para cuchillo, cosida a mano, para hojas de hasta quince centímetros. El precio es mil cuatrocientos pesos.",
        en: "Your listing says: a hand-stitched leather knife sheath for blades up to fifteen centimeters. The price is one thousand four hundred pesos.",
      },
      photo_tip: {
        es: "Sácale una foto con un cuchillo adentro, para que se vea cómo calza.",
        en: "Photograph it with a knife inside, so buyers see the fit.",
      },
    },
  },
  {
    id: "demo-verijero",
    daysAgo: 19,
    photo: PICTURES.verijero,
    stores: ["shopify", "etsy", "facebook"],
    draft: {
      item_name: { es: "cuchillo verijero", en: "verijero knife" },
      title: {
        es: "Cuchillo verijero forjado a mano, mango de asta de ciervo",
        en: "Hand-Forged Verijero Knife, Deer Antler Handle",
      },
      description: {
        es: "Un cuchillo chico, forjado a mano, con mango de asta de ciervo.\n\nHoja de acero al carbono de 10 cm; viene con funda de cuero.\n\n• Acero al carbono\n• Hoja de 10 cm\n• Mango de asta de ciervo\n• Incluye funda de cuero\n\nEscríbeme si tienes alguna pregunta.",
        en: "A small hand-forged knife with a deer antler handle.\n\n10 cm carbon steel blade; comes with a leather sheath.\n\n• Carbon steel\n• 10 cm blade (4 in)\n• Deer antler handle\n• Leather sheath included\n\nSend me a message with any questions.",
      },
      short_pitch: {
        es: "Un verijero forjado a mano, con mango de asta y funda de cuero.",
        en: "A hand-forged verijero with an antler handle and leather sheath.",
      },
      category: { es: "Cuchillos y herramientas", en: "Knives & tools" },
      attributes: [
        { key: "material", es: "Acero al carbono", en: "Carbon steel" },
        { key: "dimensions", es: "Hoja de 10 cm", en: "10 cm blade (4 in)" },
        { key: "handle", es: "Mango de asta de ciervo", en: "Deer antler handle" },
        { key: "sheath", es: "Con funda de cuero", en: "Leather sheath included" },
      ],
      tags_en: ["verijero knife", "gaucho knife", "antler handle knife", "hand forged knife", "made in uruguay"],
      tags_es: ["cuchillo verijero", "cuchillo criollo", "mango de asta", "forjado a mano"],
      price: { amount: 5200, currency: "UYU" },
      missing: [],
      readback: {
        es: "Tu anuncio dice: cuchillo verijero forjado a mano, con mango de asta de ciervo y funda de cuero. El precio es cinco mil doscientos pesos.",
        en: "Your listing says: a hand-forged verijero knife with a deer antler handle and leather sheath. The price is five thousand two hundred pesos.",
      },
      photo_tip: {
        es: "Muestra el mango de cerca: el asta es lo que más llama la atención.",
        en: "Show the handle up close: the antler is what catches the eye.",
      },
    },
  },
  {
    id: "demo-hatchet",
    daysAgo: 12,
    photo: PICTURES.hatchet,
    stores: ["shopify", "etsy"],
    draft: {
      item_name: { es: "hachuela", en: "hatchet" },
      title: {
        es: "Hachuela forjada a mano con mango de madera",
        en: "Hand-Forged Hatchet with Wooden Handle",
      },
      description: {
        es: "Cabeza forjada a mano en acero al carbono y mango de madera de 35 cm.\n\n• Acero al carbono\n• Mango de madera de 35 cm\n• Forjada a mano\n\nEscríbeme si tienes alguna pregunta.",
        en: "A hand-forged carbon steel head on a 35 cm wooden handle.\n\n• Carbon steel\n• 35 cm wooden handle (14 in)\n• Hand-forged\n\nSend me a message with any questions.",
      },
      short_pitch: {
        es: "Una hachuela forjada a mano, con mango de madera de 35 cm.",
        en: "A hand-forged hatchet on a 35 cm wooden handle.",
      },
      category: { es: "Cuchillos y herramientas", en: "Knives & tools" },
      attributes: [
        { key: "material", es: "Acero al carbono", en: "Carbon steel" },
        { key: "dimensions", es: "Mango de 35 cm", en: "35 cm handle (14 in)" },
        { key: "handle", es: "Mango de madera", en: "Wooden handle" },
        { key: "handmade", es: "Forjada a mano", en: "Hand-forged" },
      ],
      tags_en: ["hatchet", "hand forged hatchet", "camp axe", "carbon steel", "made in uruguay"],
      tags_es: ["hachuela", "hacha forjada", "forjado a mano", "acero al carbono"],
      price: { amount: 6500, currency: "UYU" },
      missing: [],
      readback: {
        es: "Tu anuncio dice: hachuela forjada a mano, con mango de madera de treinta y cinco centímetros. El precio es seis mil quinientos pesos.",
        en: "Your listing says: a hand-forged hatchet on a thirty-five centimeter wooden handle. The price is six thousand five hundred pesos.",
      },
      photo_tip: {
        es: "Saca una foto apoyada sobre un tronco, para que se entienda el tamaño.",
        en: "Shoot it resting on a log, so the size is clear.",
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
      productType: "knives_tools",
      sample: true,
      platforms: Object.fromEntries(s.stores.map((p) => [p, "listed" as const])),
      guidedCopied: {},
    }));
}
