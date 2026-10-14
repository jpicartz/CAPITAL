import type { Bi } from "./productTypes";

/*
  Shipping prices, from each carrier's own published price list.

  Not live quotes: carriers publish tariffs (PDFs, price pages) and change
  them a few times a year. These are copied from those documents, with the
  link and the date, and the screen says so. The final price is whatever the
  carrier charges at the counter.

  Covered: shipping from Uruguay (inside Uruguay, and abroad by Correo
  Uruguayo's seven country groups) and shipping inside the United States
  (USPS retail). From anywhere else the app says it has no prices yet rather
  than guess.

  Checked 2026-10-14:
  - Correo Uruguayo, "Tarifas nacionales e internacionales", valid from
    2025-11-01, prices in Uruguayan pesos, fuel surcharge included.
  - DAC, published base price for a package: $229 + 10% postal tax (tasa
    postal), plus $50 for home delivery. DAC says the final price is set when
    the package is received.
  - USPS Price List (Notice 123), retail, effective 2026-10-04 (holiday
    prices, through 2027-01-17).
*/

export type Country = "UY" | "US" | "AR" | "BR" | "CL" | "PY" | "BO" | "VE" | "MX" | "CO" | "PE" | "EC" | "CA" | "ES" | "OTHER_EU" | "OTHER";

const COUNTRY_WORDS: [RegExp, Country][] = [
  [/uruguay/i, "UY"],
  [/\b(usa|u\.s\.a?\.?|united states|estados unidos|ee\.? ?uu\.?)\b/i, "US"],
  [/argentin/i, "AR"],
  [/bra[sz]il/i, "BR"],
  [/chile/i, "CL"],
  [/paraguay/i, "PY"],
  [/bolivia/i, "BO"],
  [/venezuela/i, "VE"],
  [/m[eé]xico/i, "MX"],
  [/colombia/i, "CO"],
  [/per[uú]\b/i, "PE"],
  [/ecuador/i, "EC"],
  [/canad[aá]/i, "CA"],
  [/espa[nñ]a|spain/i, "ES"],
  [/francia|france|alemania|germany|italia|italy|portugal|reino unido|united kingdom|\buk\b|holanda|netherlands|suiza|switzerland|suecia|sweden|irlanda|ireland|b[eé]lgica|belgium|austria|polonia|poland/i, "OTHER_EU"],
];

export const US_STATES: Record<string, [number, number]> = {
  AL: [32.8, -86.8], AK: [61.4, -152.3], AZ: [34.2, -111.7], AR: [34.9, -92.4], CA: [37.2, -119.4], CO: [39.0, -105.5],
  CT: [41.6, -72.7], DE: [39.0, -75.5], DC: [38.9, -77.0], FL: [28.6, -82.4], GA: [32.7, -83.4], HI: [20.8, -156.3],
  ID: [44.4, -114.6], IL: [40.0, -89.2], IN: [39.9, -86.3], IA: [42.1, -93.5], KS: [38.5, -98.4], KY: [37.5, -85.3],
  LA: [31.1, -92.0], ME: [45.4, -69.2], MD: [39.0, -76.8], MA: [42.3, -71.8], MI: [44.3, -85.4], MN: [46.3, -94.3],
  MS: [32.7, -89.7], MO: [38.4, -92.5], MT: [47.0, -109.6], NE: [41.5, -99.8], NV: [39.3, -116.6], NH: [43.7, -71.6],
  NJ: [40.2, -74.7], NM: [34.4, -106.1], NY: [42.9, -75.5], NC: [35.6, -79.4], ND: [47.5, -100.5], OH: [40.3, -82.8],
  OK: [35.6, -97.5], OR: [43.9, -120.6], PA: [40.9, -77.8], RI: [41.7, -71.5], SC: [33.9, -80.9], SD: [44.4, -100.2],
  TN: [35.9, -86.4], TX: [31.5, -99.3], UT: [39.3, -111.7], VT: [44.1, -72.7], VA: [37.5, -78.9], WA: [47.4, -120.5],
  WV: [38.6, -80.6], WI: [44.6, -89.9], WY: [43.0, -107.6],
};

const STATE_NAMES: Record<string, string> = {
  florida: "FL", "new york": "NY", texas: "TX", california: "CA", illinois: "IL", georgia: "GA", "new jersey": "NJ",
  massachusetts: "MA", washington: "WA", arizona: "AZ", colorado: "CO", pennsylvania: "PA", ohio: "OH", michigan: "MI",
  "north carolina": "NC", virginia: "VA", tennessee: "TN", oregon: "OR", nevada: "NV", maryland: "MD", minnesota: "MN",
};

const CITY_STATE: Record<string, string> = {
  miami: "FL", orlando: "FL", tampa: "FL", "new york": "NY", brooklyn: "NY", houston: "TX", dallas: "TX", austin: "TX",
  "los angeles": "CA", "san francisco": "CA", "san diego": "CA", chicago: "IL", atlanta: "GA", boston: "MA",
  seattle: "WA", phoenix: "AZ", denver: "CO", philadelphia: "PA",
};

export interface Place {
  /** As the owner wrote it, e.g. "Montevideo, Uruguay". */
  text: string;
  country: Country | null;
  /** US state code, when the place is in the United States. */
  state?: string;
}

export function readPlace(text: string): Place {
  const t = text.trim();
  let country = COUNTRY_WORDS.find(([words]) => words.test(t))?.[1] ?? null;
  const code = t.match(/,\s*([A-Z]{2})\b/)?.[1];
  const lower = t.toLowerCase();
  const state =
    (code && US_STATES[code] ? code : undefined) ??
    Object.entries(STATE_NAMES).find(([name]) => lower.includes(name))?.[1] ??
    Object.entries(CITY_STATE).find(([city]) => lower.includes(city))?.[1];
  if (!country && state) country = "US";
  return { text: t, country, state: country === "US" ? state : undefined };
}

export interface Source {
  name: string;
  url: string;
  /** What the price is and when it was published. */
  note: Bi;
}

export interface ShippingOption {
  id: string;
  carrier: string;
  service: Bi;
  /** Delivery time as the carrier states it; left out where it publishes none. */
  days?: Bi;
  price: number;
  currency: "UYU" | "USD";
  /** Shown under the price when the carrier sets the final amount at the counter. */
  approximate?: boolean;
  source: Source;
}

export interface ShippingQuote {
  options: ShippingOption[];
  /** One line for the owner about these prices (a discount they may qualify for, an estimated zone). */
  tip?: Bi;
}

const CORREO: Source = {
  name: "Correo Uruguayo",
  url: "https://www.correo.com.uy/tarifas",
  note: { es: "Tarifa publicada, vigente desde el 01/11/2025", en: "Published price list, valid from Nov 1, 2025" },
};

const DAC: Source = {
  name: "DAC",
  url: "https://www.dac.com.uy/tarifas",
  note: {
    es: "Precio base publicado más 10% de tasa postal; DAC confirma el precio al recibir el paquete",
    en: "Published base price plus 10% postal tax; DAC confirms the price when it receives the package",
  },
};

const USPS: Source = {
  name: "USPS",
  url: "https://pe.usps.com/text/dmm300/notice123.htm",
  note: {
    es: "Precio de mostrador publicado, vigente desde el 04/10/2026",
    en: "Published retail price, effective Oct 4, 2026",
  },
};

/** Correo Uruguayo, parcels inside Uruguay (Ahíva), by weight in kg. */
const UY_NATIONAL: [number, number][] = [
  [2, 195],
  [5, 220],
  [10, 275],
  [15, 325],
  [20, 405],
  [25, 465],
  [30, 550],
];

/** DAC's published base for a package, before the 10% postal tax. */
const DAC_BASE = 229;
const DAC_HOME = 50;

/*
  Correo Uruguayo abroad: [up to kg, Express internacional, EMS, Encomienda],
  per country group. Groups as in the tariff: 1 Argentina; 2 Bolivia, Brazil,
  Chile, Paraguay, Venezuela; 3 United States; 4 rest of the Americas;
  5 Spain; 6 rest of Europe; 7 rest of the world.
*/
type Row = [number, number, number, number];
const UY_ABROAD: Record<1 | 2 | 3 | 4 | 5 | 6 | 7, Row[]> = {
  1: [
    [0.5, 1900, 1800, 1675], [1, 2130, 2055, 1675], [1.5, 2245, 2185, 1925], [2, 2360, 2315, 2055], [2.5, 2585, 2570, 2315],
    [3, 2820, 2695, 2440], [3.5, 3055, 2955, 2695], [4, 3280, 3210, 2830], [4.5, 3565, 3470, 3080], [5, 3680, 3595, 3210],
    [6, 3910, 3850, 3595], [7, 4315, 4240, 3985], [8, 4715, 4495, 4365], [9, 4890, 4750, 4495], [10, 5235, 5135, 4750],
  ],
  2: [
    [0.5, 2190, 1675, 1545], [1, 2420, 1975, 1800], [1.5, 2650, 2130, 1925], [2, 2880, 2430, 2185], [2.5, 2995, 2695, 2440],
    [3, 3220, 2955, 2695], [3.5, 3565, 3525, 2830], [4, 3795, 3680, 3080], [4.5, 4025, 3905, 3345], [5, 4255, 4060, 3470],
    [6, 4600, 4435, 3985], [7, 4890, 4745, 4365], [8, 5175, 5045, 4750], [9, 5520, 5350, 5265], [10, 6445, 6260, 5650],
  ],
  3: [
    [0.5, 2305, 2055, 1675], [1, 2420, 2315, 2055], [1.5, 2820, 2695, 2440], [2, 3220, 3080, 2830], [2.5, 3565, 3470, 3210],
    [3, 4140, 3985, 3595], [3.5, 4485, 4365, 3985], [4, 4945, 4750, 4365], [4.5, 5290, 5135, 4750], [5, 5635, 5520, 5135],
    [6, 6445, 6290, 5910], [7, 7190, 7065, 6675], [8, 7940, 7835, 7445], [9, 8685, 8600, 8215], [10, 9490, 9370, 8990],
  ],
  4: [
    [0.5, 2420, 2185, 1675], [1, 2585, 2440, 1925], [1.5, 2880, 2830, 2185], [2, 3220, 3080, 2440], [2.5, 3680, 3470, 2695],
    [3, 3910, 3725, 3080], [3.5, 4140, 3985, 3345], [4, 4485, 4365, 3595], [4.5, 4775, 4620, 3985], [5, 5005, 4880, 4240],
    [6, 5810, 5650, 4880], [7, 6330, 6165, 5395], [8, 7135, 6930, 6035], [9, 7595, 7445, 6675], [10, 8220, 8085, 7190],
  ],
  5: [
    [0.5, 2420, 2315, 1675], [1, 2650, 2570, 1800], [1.5, 3055, 2955, 2055], [2, 3340, 3210, 2315], [2.5, 3740, 3595, 2570],
    [3, 4025, 3850, 2830], [3.5, 4255, 4110, 3080], [4, 4715, 4495, 3210], [4.5, 4890, 4750, 3470], [5, 5175, 5005, 3725],
    [6, 5985, 5775, 4240], [7, 6385, 6290, 4620], [8, 7190, 7065, 5135], [9, 7710, 7570, 5650], [10, 8395, 8215, 6035],
  ],
  6: [
    [0.5, 2475, 2440, 1925], [1, 2820, 2695, 2185], [1.5, 3220, 3080, 2315], [2, 3450, 3345, 2570], [2.5, 3855, 3725, 2830],
    [3, 4085, 3985, 3080], [3.5, 4315, 4240, 3345], [4, 4775, 4620, 3470], [4.5, 5005, 4880, 3725], [5, 5290, 5135, 3985],
    [6, 5985, 5910, 4495], [7, 6500, 6415, 4880], [8, 7305, 7190, 5395], [9, 7825, 7700, 5840], [10, 8450, 8340, 6290],
  ],
  7: [
    [0.5, 2935, 2570, 2055], [1, 3220, 2885, 2315], [1.5, 3450, 3190, 2440], [2, 3795, 3495, 2695], [2.5, 4025, 3850, 2955],
    [3, 4200, 4110, 3210], [3.5, 4485, 4365, 3470], [4, 4945, 4750, 3595], [4.5, 5175, 5005, 3850], [5, 5405, 5265, 4110],
    [6, 6215, 6035, 4620], [7, 6730, 6550, 5340], [8, 7480, 7320, 5690], [9, 7990, 7835, 6010], [10, 8970, 8810, 6685],
  ],
};

const GROUP: Partial<Record<Country, 1 | 2 | 3 | 4 | 5 | 6 | 7>> = {
  AR: 1, BR: 2, CL: 2, PY: 2, BO: 2, VE: 2, US: 3, MX: 4, CO: 4, PE: 4, EC: 4, CA: 4, ES: 5, OTHER_EU: 6, OTHER: 7,
};

/*
  USPS retail, by pounds (1-10) and zone (1-8). Index 0 is "up to 8 oz" for
  Ground Advantage; Priority Mail starts at 1 lb.
*/
const USPS_GROUND: number[][] = [
  [8.4, 8.55, 8.65, 8.8, 9.35, 9.5, 9.7, 10.2],
  [10.05, 10.45, 10.7, 11.1, 11.7, 12.1, 12.7, 13.65],
  [11.3, 12.0, 12.7, 13.5, 14.85, 15.85, 17.2, 19.8],
  [11.8, 12.5, 13.15, 14.2, 15.7, 17.2, 19.7, 23.15],
  [13.05, 13.55, 14.45, 15.65, 17.8, 19.7, 22.3, 25.65],
  [13.75, 14.35, 15.35, 16.6, 18.85, 21.0, 23.8, 27.45],
  [14.3, 14.7, 15.65, 17.15, 19.8, 22.45, 25.75, 29.75],
  [14.8, 15.2, 16.2, 17.9, 20.85, 23.95, 27.65, 32.0],
  [15.4, 15.65, 16.6, 18.45, 21.8, 25.5, 29.85, 34.55],
  [15.9, 16.2, 17.05, 19.1, 22.8, 26.95, 32.15, 37.1],
  [16.75, 17.1, 18.05, 20.2, 24.25, 28.9, 34.7, 40.85],
];
const USPS_PRIORITY: number[][] = [
  [11.5, 12.0, 12.15, 12.4, 14.05, 15.5, 16.6, 17.95],
  [11.5, 12.0, 12.15, 12.4, 14.05, 15.5, 16.6, 17.95],
  [12.45, 13.15, 13.95, 14.85, 17.85, 19.15, 20.45, 22.55],
  [12.95, 13.8, 14.5, 15.65, 19.05, 21.95, 24.85, 28.1],
  [14.25, 14.85, 15.85, 17.15, 22.85, 27.45, 30.5, 33.95],
  [15.1, 15.75, 16.85, 18.3, 24.2, 29.1, 34.8, 39.0],
  [15.7, 16.15, 17.25, 19.0, 25.35, 31.75, 39.1, 43.95],
  [16.35, 16.85, 17.9, 19.85, 27.2, 34.4, 43.25, 48.85],
  [17.05, 17.3, 18.4, 20.5, 28.5, 37.2, 47.45, 53.8],
  [17.65, 17.95, 18.9, 21.65, 29.55, 39.8, 51.55, 58.55],
  [18.6, 19.05, 20.0, 22.55, 30.75, 42.7, 55.65, 63.4],
];

function miles(a: [number, number], b: [number, number]): number {
  const rad = Math.PI / 180;
  const dLat = (b[0] - a[0]) * rad;
  const dLon = (b[1] - a[1]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLon / 2) ** 2;
  return 3959 * 2 * Math.asin(Math.sqrt(h));
}

/**
 * USPS prices by "zone", which is set by distance between the two ZIP codes.
 * Without ZIPs, estimate it from the two states (or the same city), and say so.
 */
export function uspsZone(from: Place, to: Place): number {
  if (from.text.split(",")[0].trim().toLowerCase() === to.text.split(",")[0].trim().toLowerCase()) return 1;
  if (!from.state || !to.state) return 5;
  if (from.state === to.state) return 3;
  const d = miles(US_STATES[from.state], US_STATES[to.state]);
  return d <= 300 ? 3 : d <= 600 ? 4 : d <= 1000 ? 5 : d <= 1400 ? 6 : d <= 1800 ? 7 : 8;
}

const bandFor = (rows: [number, ...number[]][], kg: number) => rows.find((r) => kg <= r[0]) ?? null;

/** What a package of this weight costs to send between these two places, from published prices. */
export function quoteShipping(from: Place, to: Place, kg: number): ShippingQuote | null {
  if (from.country === "UY" && to.country === "UY") {
    const correo = bandFor(UY_NATIONAL, kg);
    const options: ShippingOption[] = [];
    if (correo) {
      options.push({
        id: "correo-uy",
        carrier: "Correo Uruguayo",
        service: { es: "Paquete nacional (Ahíva)", en: "National parcel (Ahíva)" },
        days: { es: "3 días hábiles a capitales y ciudades principales", en: "3 business days to main cities" },
        price: correo[1],
        currency: "UYU",
        source: CORREO,
      });
    }
    if (kg <= 30) {
      const agency = Math.round(DAC_BASE * 1.1);
      options.push(
        {
          id: "dac-agency",
          carrier: "DAC",
          service: { es: "Retiro en agencia", en: "Pickup at a DAC branch" },
          days: { es: "24 a 48 h hábiles", en: "24 to 48 business hours" },
          price: agency,
          currency: "UYU",
          approximate: true,
          source: DAC,
        },
        {
          id: "dac-home",
          carrier: "DAC",
          service: { es: "Entrega a domicilio", en: "Home delivery" },
          days: { es: "24 a 48 h hábiles", en: "24 to 48 business hours" },
          price: agency + DAC_HOME,
          currency: "UYU",
          approximate: true,
          source: DAC,
        },
      );
    }
    return { options: options.sort((a, b) => a.price - b.price) };
  }

  if (from.country === "UY" && to.country) {
    const row = bandFor(UY_ABROAD[GROUP[to.country] ?? 7], kg);
    if (!row) return null;
    const [, express, ems, parcel] = row;
    return {
      options: [
        {
          id: "correo-encomienda",
          carrier: "Correo Uruguayo",
          service: { es: "Encomienda internacional (la más económica)", en: "International parcel (cheapest)" },
          price: parcel,
          currency: "UYU",
          source: CORREO,
        },
        {
          id: "correo-ems",
          carrier: "Correo Uruguayo",
          service: { es: "EMS, con seguimiento", en: "EMS, tracked" },
          price: ems,
          currency: "UYU",
          source: CORREO,
        },
        {
          id: "correo-express",
          carrier: "Correo Uruguayo",
          service: { es: "Express internacional (la más rápida)", en: "International Express (fastest)" },
          price: express,
          currency: "UYU",
          source: CORREO,
        },
      ],
      tip: {
        es: "Correo Uruguayo no publica plazos de entrega al exterior: pregúntalos en el mostrador. Con Exporta Fácil y certificado PYME, hace 30% de descuento en EMS y 15% en Express.",
        en: "Correo Uruguayo doesn't publish delivery times abroad: ask at the counter. With Exporta Fácil and an SME certificate, it takes 30% off EMS and 15% off Express.",
      },
    };
  }

  if (from.country === "US" && to.country === "US") {
    const lb = Math.ceil(kg * 2.2046);
    if (lb > 10) return null;
    const zone = uspsZone(from, to);
    const groundRow = kg <= 0.226 ? 0 : lb;
    return {
      options: [
        {
          id: "usps-ground",
          carrier: "USPS",
          service: { es: "Ground Advantage", en: "Ground Advantage" },
          days: { es: "2 a 5 días", en: "2 to 5 days" },
          price: USPS_GROUND[groundRow][zone - 1],
          currency: "USD",
          source: USPS,
        },
        {
          id: "usps-priority",
          carrier: "USPS",
          service: { es: "Priority Mail", en: "Priority Mail" },
          days: { es: "2 a 3 días", en: "2 to 3 days" },
          price: USPS_PRIORITY[lb][zone - 1],
          currency: "USD",
          source: USPS,
        },
      ],
      tip: {
        es: `Zona ${zone} estimada según las ciudades; con los códigos postales, USPS puede cobrar otra zona. Comprar la etiqueta online suele ser más barato que en el mostrador.`,
        en: `Zone ${zone}, estimated from the two cities; with the ZIP codes USPS may use a different zone. Labels bought online are usually cheaper than at the counter.`,
      },
    };
  }

  return null;
}

/** A sensible starting weight for the packed box, by kind of product. */
export const TYPICAL_KG: Record<string, number> = {
  jewelry: 0.5,
  knives_tools: 1,
  clothing: 1,
  food: 1,
  beauty: 1,
  toys_kids: 1,
  bags: 2,
  home_decor: 2,
  art: 2,
  vintage_used: 2,
  other: 2,
};

export const WEIGHT_CHOICES = [0.5, 1, 2, 5, 10];
