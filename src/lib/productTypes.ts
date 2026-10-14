import type { ListingDraft } from "./schema";

/*
  What a buyer needs to know, by kind of product. This is the app's own
  knowledge, written down, not something the AI makes up per item:

  - the AI picks the type, spots what the owner already said, and words the
    questions for this particular item (with likely answers to tap);
  - this file guarantees the coverage. A required fact the AI forgot to ask
    about is asked anyway, with the default wording below.

  Keys double as listing attribute keys, so an answer lands in the right
  place. material / color / dimensions / condition / quantity / ingredients /
  allergens are the ones the store formats read (see platforms.ts).
*/

export interface Bi {
  es: string;
  en: string;
}

export const FIELD_KINDS = ["choice", "multi", "number", "dimensions", "yesno", "text"] as const;
export type FieldKind = (typeof FIELD_KINDS)[number];

export interface PlaybookField {
  key: string;
  label: Bi;
  /** What this fact means, for the AI. */
  hint: string;
  /** Default wording, used when the AI didn't write its own. */
  question: Bi;
  kind: FieldKind;
  options?: Bi[];
  units?: string[];
  /** Asked whenever the owner hasn't said it. */
  required?: boolean;
}

export interface ProductType {
  id: string;
  label: Bi;
  /** Examples, for the AI. */
  examples: string;
  fields: PlaybookField[];
  /** What buyers of this type weigh most, for the copy. */
  copyFocus: string;
}

const b = (es: string, en: string): Bi => ({ es, en });

const LENGTH_UNITS = ["cm", "in"];

const QUANTITY: PlaybookField = {
  key: "quantity",
  label: b("Cantidad", "Quantity"),
  hint: "how many are available to sell",
  question: b("¿Cuántos tienes para vender?", "How many do you have to sell?"),
  kind: "number",
};

const HANDMADE: PlaybookField = {
  key: "handmade",
  label: b("Hecho a mano", "Handmade"),
  hint: "whether the owner makes it by hand",
  question: b("¿Lo haces tú a mano?", "Do you make it by hand yourself?"),
  kind: "yesno",
};

export const PRODUCT_TYPES: ProductType[] = [
  {
    id: "bags",
    label: b("Bolsos y cuero", "Bags & leather goods"),
    examples: "handbags, backpacks, wallets, belts, leather goods",
    copyFocus:
      "the material and how it was made, the exact size and what fits inside, how it closes, and how it is carried",
    fields: [
      {
        key: "material",
        label: b("Material", "Material"),
        hint: "what it is made of (type of leather, canvas, fabric)",
        question: b("¿De qué material es?", "What is it made of?"),
        kind: "choice",
        options: [b("Cuero vacuno", "Cowhide leather"), b("Cuero sintético", "Faux leather"), b("Lona", "Canvas"), b("Tela", "Fabric")],
        required: true,
      },
      {
        key: "dimensions",
        label: b("Medidas", "Size"),
        hint: "width × height (× depth)",
        question: b("¿Cuánto mide?", "How big is it?"),
        kind: "dimensions",
        units: LENGTH_UNITS,
        required: true,
      },
      {
        key: "closure",
        label: b("Cierre", "Closure"),
        hint: "how it closes (zipper, magnetic snap, buckle, flap, open top)",
        question: b("¿Cómo se cierra?", "How does it close?"),
        kind: "choice",
        options: [b("Cierre (cremallera)", "Zipper"), b("Broche magnético", "Magnetic snap"), b("Hebilla", "Buckle"), b("Solapa", "Flap"), b("Abierto", "Open top")],
      },
      {
        key: "strap",
        label: b("Correa", "Strap"),
        hint: "how it is carried (long adjustable strap, short handles, no strap)",
        question: b("¿Cómo se lleva?", "How is it carried?"),
        kind: "choice",
        options: [b("Correa larga regulable", "Long adjustable strap"), b("Correa corta al hombro", "Short shoulder strap"), b("Asas de mano", "Hand straps"), b("Sin correa", "No strap")],
      },
      {
        key: "interior",
        label: b("Interior", "Inside"),
        hint: "lining and pockets",
        question: b("¿Cómo es por dentro?", "What is it like inside?"),
        kind: "multi",
        options: [b("Bolsillo interior", "Inside pocket"), b("Bolsillo con cierre", "Zip pocket"), b("Forro de tela", "Fabric lining"), b("Sin forro", "Unlined")],
      },
      QUANTITY,
    ],
  },
  {
    id: "clothing",
    label: b("Ropa y calzado", "Clothing & shoes"),
    examples: "dresses, shirts, sweaters, pants, shoes, hats, scarves",
    copyFocus:
      "the size and how it fits, the fabric and how it feels, the condition, the garment's measurements, and how to care for it",
    fields: [
      {
        key: "size",
        label: b("Talla", "Size"),
        hint: "the labeled size (S/M/L, a number, or one size)",
        question: b("¿Qué talla es?", "What size is it?"),
        kind: "choice",
        options: [b("XS", "XS"), b("S", "S"), b("M", "M"), b("L", "L"), b("XL", "XL"), b("Talla única", "One size")],
        required: true,
      },
      {
        key: "material",
        label: b("Tela", "Fabric"),
        hint: "the fabric or material",
        question: b("¿De qué tela es?", "What fabric is it?"),
        kind: "choice",
        options: [b("Algodón", "Cotton"), b("Lino", "Linen"), b("Lana", "Wool"), b("Poliéster", "Polyester"), b("Denim (jean)", "Denim"), b("Mezcla", "Blend")],
        required: true,
      },
      {
        key: "condition",
        label: b("Estado", "Condition"),
        hint: "new, handmade new, or used and how used",
        question: b("¿En qué estado está?", "What condition is it in?"),
        kind: "choice",
        options: [b("Nuevo", "New"), b("Nuevo, hecho a mano", "New, handmade"), b("Usado, como nuevo", "Used, like new"), b("Usado, en buen estado", "Used, good condition")],
        required: true,
      },
      {
        key: "fit",
        label: b("Ajuste", "Fit"),
        hint: "how it fits on the body (fitted, regular, loose)",
        question: b("¿Cómo queda puesto?", "How does it fit?"),
        kind: "choice",
        options: [b("Ajustado", "Fitted"), b("Regular", "Regular"), b("Holgado", "Loose")],
      },
      {
        key: "dimensions",
        label: b("Medidas", "Measurements"),
        hint: "the garment's own measurements (length, chest or waist)",
        question: b("¿Qué medidas tiene la prenda? (largo, pecho o cintura)", "What are the garment's measurements? (length, chest or waist)"),
        kind: "text",
      },
      {
        key: "care",
        label: b("Cuidado", "Care"),
        hint: "how to wash it",
        question: b("¿Cómo se lava?", "How do you wash it?"),
        kind: "choice",
        options: [b("En lavadora", "Machine wash"), b("A mano", "Hand wash"), b("Limpieza en seco", "Dry clean")],
      },
      QUANTITY,
    ],
  },
  {
    id: "jewelry",
    label: b("Joyería y accesorios", "Jewelry & accessories"),
    examples: "earrings, necklaces, bracelets, rings, hair accessories",
    copyFocus:
      "the metal or material and whether it is solid or plated, any stones or beads, the exact size, how it fastens, and that it is handmade if the owner says so",
    fields: [
      {
        key: "material",
        label: b("Material", "Material"),
        hint: "the metal or main material, and whether it is solid or plated",
        question: b("¿De qué metal o material es?", "What metal or material is it?"),
        kind: "choice",
        options: [b("Plata 925", "925 sterling silver"), b("Baño de oro", "Gold plated"), b("Acero inoxidable", "Stainless steel"), b("Alpaca", "Nickel silver"), b("Cobre", "Copper"), b("Cuentas o mostacillas", "Beads")],
        required: true,
      },
      {
        key: "dimensions",
        label: b("Medida", "Size"),
        hint: "length of a chain or bracelet, drop of an earring, ring size",
        question: b("¿Cuánto mide?", "How long or big is it?"),
        kind: "number",
        units: ["cm", "mm", "in"],
        required: true,
      },
      {
        key: "stone",
        label: b("Piedras", "Stones"),
        hint: "stones, pearls or beads, and whether they are natural",
        question: b("¿Lleva piedras o cuentas? ¿Cuáles?", "Does it have stones or beads? Which ones?"),
        kind: "text",
      },
      {
        key: "closure",
        label: b("Cierre", "Fastening"),
        hint: "how it fastens (hook, post and back, lobster clasp, elastic)",
        question: b("¿Cómo se abrocha?", "How does it fasten?"),
        kind: "choice",
        options: [b("Gancho", "Hook"), b("Pasante con tope", "Post and back"), b("Broche mosquetón", "Lobster clasp"), b("Elástico", "Elastic")],
      },
      {
        key: "hypoallergenic",
        label: b("Hipoalergénico", "Hypoallergenic"),
        hint: "whether the owner says it is nickel-free",
        question: b("¿Es sin níquel (hipoalergénico)?", "Is it nickel-free (hypoallergenic)?"),
        kind: "yesno",
      },
      HANDMADE,
      QUANTITY,
    ],
  },
  {
    id: "knives_tools",
    label: b("Cuchillos y herramientas", "Knives & tools"),
    examples: "handmade knives, cleavers, axes, hand tools, leather sheaths for blades",
    copyFocus:
      "the steel and how the blade was made, the blade length, the handle material, whether a sheath comes with it, and that it is handmade. Never claim sharpness, edge retention, hardness or uses the owner did not state",
    fields: [
      {
        key: "material",
        label: b("Acero", "Steel"),
        hint: "the blade's steel",
        question: b("¿De qué acero es la hoja?", "What steel is the blade?"),
        kind: "choice",
        options: [b("Acero al carbono", "Carbon steel"), b("Acero inoxidable", "Stainless steel"), b("Damasco", "Damascus"), b("Acero reciclado", "Recycled steel")],
        required: true,
      },
      {
        key: "dimensions",
        label: b("Largo de la hoja", "Blade length"),
        hint: "blade length (and overall length if said)",
        question: b("¿Cuánto mide la hoja?", "How long is the blade?"),
        kind: "number",
        units: LENGTH_UNITS,
        required: true,
      },
      {
        key: "handle",
        label: b("Mango", "Handle"),
        hint: "what the handle is made of",
        question: b("¿De qué es el mango?", "What is the handle made of?"),
        kind: "choice",
        options: [b("Madera", "Wood"), b("Asta de ciervo", "Deer antler"), b("Hueso", "Bone"), b("Cuerno", "Horn"), b("Micarta", "Micarta")],
        required: true,
      },
      {
        key: "sheath",
        label: b("Funda", "Sheath"),
        hint: "whether a sheath comes with it, and what it is made of",
        question: b("¿Viene con funda?", "Does it come with a sheath?"),
        kind: "choice",
        options: [b("Funda de cuero", "Leather sheath"), b("Funda de cuero hecha a mano", "Handmade leather sheath"), b("Sin funda", "No sheath")],
      },
      HANDMADE,
      QUANTITY,
    ],
  },
  {
    id: "home_decor",
    label: b("Hogar y decoración", "Home & decor"),
    examples: "ceramics, plant pots, textiles, baskets, wood pieces, small furniture",
    copyFocus:
      "the material and how it was made, the exact size, where it can be used, and how to care for it",
    fields: [
      {
        key: "material",
        label: b("Material", "Material"),
        hint: "what it is made of",
        question: b("¿De qué material es?", "What is it made of?"),
        kind: "choice",
        options: [b("Cerámica", "Ceramic"), b("Madera", "Wood"), b("Vidrio", "Glass"), b("Tela", "Fabric"), b("Fibra natural", "Natural fiber"), b("Metal", "Metal")],
        required: true,
      },
      {
        key: "dimensions",
        label: b("Medidas", "Size"),
        hint: "width × height (× depth), or diameter",
        question: b("¿Cuánto mide?", "How big is it?"),
        kind: "dimensions",
        units: LENGTH_UNITS,
        required: true,
      },
      {
        key: "use",
        label: b("Uso", "Use"),
        hint: "indoor, outdoor or both; food-safe if it is tableware",
        question: b("¿Es para interior o exterior?", "Is it for indoors or outdoors?"),
        kind: "choice",
        options: [b("Interior", "Indoors"), b("Exterior", "Outdoors"), b("Ambos", "Both")],
      },
      {
        key: "care",
        label: b("Cuidado", "Care"),
        hint: "how to clean it",
        question: b("¿Cómo se limpia?", "How do you clean it?"),
        kind: "text",
      },
      HANDMADE,
      QUANTITY,
    ],
  },
  {
    id: "food",
    label: b("Comida y bebida", "Food & drink"),
    examples: "baked goods, sweets, preserves, prepared meals, drinks",
    copyFocus:
      "the flavor and the ingredients exactly as the owner states them, allergens exactly as stated, the portion or weight, and how fresh it is and how to store it. No health claims",
    fields: [
      {
        key: "ingredients",
        label: b("Ingredientes", "Ingredients"),
        hint: "the main ingredients",
        question: b("¿Qué ingredientes lleva?", "What ingredients are in it?"),
        kind: "text",
        required: true,
      },
      {
        key: "allergens",
        label: b("Alérgenos", "Allergens"),
        hint: "which common allergens it contains",
        question: b("¿Contiene alguno de estos alérgenos?", "Does it contain any of these allergens?"),
        kind: "multi",
        options: [b("Gluten", "Gluten"), b("Leche", "Milk"), b("Huevo", "Egg"), b("Frutos secos", "Tree nuts"), b("Maní (cacahuate)", "Peanuts"), b("Soja", "Soy"), b("Ninguno de estos", "None of these")],
        required: true,
      },
      {
        key: "net_weight",
        label: b("Peso o porción", "Weight or portion"),
        hint: "net weight, volume, or how many pieces per order",
        question: b("¿Cuánto trae? (peso o unidades)", "How much is in it? (weight or pieces)"),
        kind: "number",
        units: ["g", "kg", "unidades", "ml", "oz"],
        required: true,
      },
      {
        key: "shelf_life",
        label: b("Duración", "Shelf life"),
        hint: "how long it keeps and how to store it",
        question: b("¿Cuánto dura y cómo se guarda?", "How long does it keep, and how is it stored?"),
        kind: "text",
      },
      {
        key: "production_time",
        label: b("Anticipación", "Lead time"),
        hint: "how far ahead it must be ordered",
        question: b("¿Con cuánta anticipación hay que pedirlo?", "How far ahead does it need to be ordered?"),
        kind: "choice",
        options: [b("En el día", "Same day"), b("1 día antes", "1 day ahead"), b("2 a 3 días antes", "2 to 3 days ahead")],
      },
    ],
  },
  {
    id: "art",
    label: b("Arte e ilustración", "Art & prints"),
    examples: "paintings, drawings, prints, photography, sculpture",
    copyFocus:
      "whether it is an original or a print, the technique and surface, the exact size, and whether it comes framed and signed",
    fields: [
      {
        key: "technique",
        label: b("Técnica", "Technique"),
        hint: "the medium",
        question: b("¿Con qué técnica está hecho?", "What technique is it?"),
        kind: "choice",
        options: [b("Óleo", "Oil"), b("Acrílico", "Acrylic"), b("Acuarela", "Watercolor"), b("Impresión", "Print"), b("Fotografía", "Photograph"), b("Digital", "Digital")],
        required: true,
      },
      {
        key: "dimensions",
        label: b("Medidas", "Size"),
        hint: "width × height",
        question: b("¿Cuánto mide?", "How big is it?"),
        kind: "dimensions",
        units: LENGTH_UNITS,
        required: true,
      },
      {
        key: "edition",
        label: b("Original o copia", "Original or print"),
        hint: "one-of-a-kind original, limited edition or open print",
        question: b("¿Es un original o una copia?", "Is it an original or a print?"),
        kind: "choice",
        options: [b("Original único", "One-of-a-kind original"), b("Edición limitada", "Limited edition"), b("Copia impresa", "Print")],
        required: true,
      },
      {
        key: "framed",
        label: b("Marco", "Frame"),
        hint: "whether it comes framed",
        question: b("¿Viene con marco?", "Does it come framed?"),
        kind: "yesno",
      },
      {
        key: "signed",
        label: b("Firma", "Signature"),
        hint: "whether the artist signed it",
        question: b("¿Está firmado?", "Is it signed?"),
        kind: "yesno",
      },
    ],
  },
  {
    id: "beauty",
    label: b("Belleza, jabones y velas", "Beauty, soaps & candles"),
    examples: "soaps, candles, creams, balms, perfumes",
    copyFocus:
      "the scent, the ingredients exactly as stated, the size or weight, and that it is handmade if the owner says so. No medical or skin-treatment claims",
    fields: [
      {
        key: "ingredients",
        label: b("Ingredientes", "Ingredients"),
        hint: "the main ingredients",
        question: b("¿Qué ingredientes lleva?", "What is it made with?"),
        kind: "text",
        required: true,
      },
      {
        key: "volume",
        label: b("Tamaño", "Size"),
        hint: "net weight or volume",
        question: b("¿Cuánto trae?", "How much is in it?"),
        kind: "number",
        units: ["g", "ml", "oz"],
        required: true,
      },
      {
        key: "scent",
        label: b("Aroma", "Scent"),
        hint: "what it smells like, or unscented",
        question: b("¿Qué aroma tiene?", "What does it smell like?"),
        kind: "text",
      },
      {
        key: "shelf_life",
        label: b("Duración", "How long it lasts"),
        hint: "burn time for a candle, or how long it keeps",
        question: b("¿Cuánto dura?", "How long does it last?"),
        kind: "text",
      },
      HANDMADE,
      QUANTITY,
    ],
  },
  {
    id: "toys_kids",
    label: b("Juguetes y niños", "Toys & kids"),
    examples: "toys, stuffed animals, baby items, children's games",
    copyFocus:
      "the age it is for, the materials, the size, and safety facts the owner states, such as small parts",
    fields: [
      {
        key: "age_range",
        label: b("Edad", "Age"),
        hint: "the age it is meant for",
        question: b("¿Para qué edad es?", "What age is it for?"),
        kind: "choice",
        options: [b("0 a 12 meses", "0 to 12 months"), b("1 a 3 años", "1 to 3 years"), b("3 a 6 años", "3 to 6 years"), b("Más de 6 años", "6 years and up")],
        required: true,
      },
      {
        key: "material",
        label: b("Material", "Material"),
        hint: "what it is made of and filled with",
        question: b("¿De qué material es?", "What is it made of?"),
        kind: "choice",
        options: [b("Tela de algodón", "Cotton fabric"), b("Lana", "Wool"), b("Madera", "Wood"), b("Plástico", "Plastic")],
        required: true,
      },
      {
        key: "small_parts",
        label: b("Piezas pequeñas", "Small parts"),
        hint: "whether it has small parts a baby could swallow",
        question: b("¿Tiene piezas pequeñas?", "Does it have small parts?"),
        kind: "yesno",
        required: true,
      },
      {
        key: "dimensions",
        label: b("Medidas", "Size"),
        hint: "height or width × height",
        question: b("¿Cuánto mide?", "How big is it?"),
        kind: "dimensions",
        units: LENGTH_UNITS,
      },
      {
        key: "care",
        label: b("Cuidado", "Care"),
        hint: "how to wash or clean it",
        question: b("¿Cómo se lava?", "How do you clean it?"),
        kind: "text",
      },
      QUANTITY,
    ],
  },
  {
    id: "vintage_used",
    label: b("Vintage y usados", "Vintage & second-hand"),
    examples: "antiques, collectibles, used electronics, second-hand furniture",
    copyFocus:
      "the honest condition with every flaw named, the age or era, the brand, the size, and whether it works",
    fields: [
      {
        key: "condition",
        label: b("Estado", "Condition"),
        hint: "overall condition",
        question: b("¿En qué estado está?", "What condition is it in?"),
        kind: "choice",
        options: [b("Como nuevo", "Like new"), b("Buen estado", "Good condition"), b("Con detalles de uso", "Shows wear"), b("Para restaurar", "Needs restoring")],
        required: true,
      },
      {
        key: "flaws",
        label: b("Detalles", "Flaws"),
        hint: "any damage, wear or missing parts, stated plainly",
        question: b("¿Tiene algún detalle o defecto? Cuéntalo tal cual.", "Any flaws or damage? Tell it as it is."),
        kind: "text",
        required: true,
      },
      {
        key: "era",
        label: b("Época", "Era"),
        hint: "the year or decade it is from",
        question: b("¿De qué año o época es?", "What year or era is it from?"),
        kind: "text",
      },
      {
        key: "brand",
        label: b("Marca", "Brand"),
        hint: "the maker or brand, if known",
        question: b("¿De qué marca es?", "What brand is it?"),
        kind: "text",
      },
      {
        key: "dimensions",
        label: b("Medidas", "Size"),
        hint: "width × height (× depth)",
        question: b("¿Cuánto mide?", "How big is it?"),
        kind: "dimensions",
        units: LENGTH_UNITS,
      },
    ],
  },
  {
    id: "other",
    label: b("Otro producto", "Something else"),
    examples: "anything that fits none of the above",
    copyFocus: "what it is made of, its size, its condition, and what makes this one different",
    fields: [
      {
        key: "material",
        label: b("Material", "Material"),
        hint: "what it is made of",
        question: b("¿De qué está hecho?", "What is it made of?"),
        kind: "text",
        required: true,
      },
      {
        key: "dimensions",
        label: b("Medidas", "Size"),
        hint: "width × height (× depth)",
        question: b("¿Cuánto mide?", "How big is it?"),
        kind: "dimensions",
        units: LENGTH_UNITS,
        required: true,
      },
      {
        key: "condition",
        label: b("Estado", "Condition"),
        hint: "new or used",
        question: b("¿Es nuevo o usado?", "Is it new or used?"),
        kind: "choice",
        options: [b("Nuevo", "New"), b("Nuevo, hecho a mano", "New, handmade"), b("Usado", "Used")],
      },
      QUANTITY,
    ],
  },
];

export const PRODUCT_TYPE_IDS = PRODUCT_TYPES.map((t) => t.id);

export function productType(id: string | null | undefined): ProductType {
  return PRODUCT_TYPES.find((t) => t.id === id) ?? PRODUCT_TYPES[PRODUCT_TYPES.length - 1];
}

/** One question on the interview screen. */
export interface InterviewQuestion {
  field: string;
  label: Bi;
  question: Bi;
  kind: FieldKind;
  options: Bi[];
  units: string[];
  required: boolean;
}

export interface KnownFact {
  field: string;
  es: string;
  en: string;
}

/** What the understand step returns: the type, what was already said, what to ask. */
export interface Understanding {
  productType: string;
  itemName: Bi;
  known: KnownFact[];
  questions: InterviewQuestion[];
  /** The owner already said the price, so the interview doesn't ask it. */
  priceKnown: boolean;
}

export interface InterviewAnswer {
  field: string;
  /** English label, for the AI that writes the listing. */
  label: string;
  /** The owner's answer, as tapped or typed, in their language. */
  answer: string;
  /** Both languages, when the answer was tapped (an option has both); typed answers have one. */
  both?: Bi;
}

/** What the interview hands to the listing writer. */
export interface Interview {
  productType: string;
  /** What the first look already recognized, so the writer files it under the same keys. */
  known?: { field: string; fact: string }[];
  answers: InterviewAnswer[];
  skipped: string[];
  price?: { amount: number; currency: string };
}

export const MAX_QUESTIONS = 4;

/** A question as the AI proposes it: any of it may be missing or off-list. */
export interface ProposedQuestion {
  field?: string;
  label?: Partial<Bi>;
  question?: Partial<Bi>;
  kind?: string;
  options?: Partial<Bi>[];
  units?: string[];
}

const key = (value: string) => value.trim().toLowerCase().replace(/[\s-]+/g, "_").slice(0, 40);

function fromPlaybook(field: PlaybookField): InterviewQuestion {
  return {
    field: field.key,
    label: field.label,
    question: field.question,
    kind: field.kind,
    options: field.options ?? [],
    units: field.units ?? [],
    required: Boolean(field.required),
  };
}

/** The playbook's own questions for a type, minus what is already known. */
export function defaultQuestions(typeId: string, known: Iterable<string> = []): InterviewQuestion[] {
  const skip = new Set(known);
  return planQuestions(typeId, skip, []);
}

/**
 * Turn the AI's proposed questions into the ones the screen shows.
 *
 * Drops anything already known, repairs a question that can't be rendered
 * (a "choice" with no options), adds required playbook facts the AI left
 * out, puts required ones first, and keeps the interview short.
 */
export function planQuestions(
  typeId: string,
  known: Set<string>,
  proposed: ProposedQuestion[],
  max = MAX_QUESTIONS,
): InterviewQuestion[] {
  const type = productType(typeId);
  const byKey = new Map(type.fields.map((f) => [f.key, f]));
  const out: InterviewQuestion[] = [];
  const seen = new Set<string>(["price"]);

  for (const q of proposed) {
    const field = key(q.field ?? "");
    if (!field || seen.has(field) || known.has(field)) continue;
    const base = byKey.get(field);
    const text = q.question?.es?.trim() && q.question?.en?.trim() ? (q.question as Bi) : base?.question;
    if (!text) continue;
    const label = base?.label ?? (q.label?.es?.trim() && q.label?.en?.trim() ? (q.label as Bi) : null);
    if (!label) continue;

    let kind = (FIELD_KINDS as readonly string[]).includes(q.kind ?? "") ? (q.kind as FieldKind) : (base?.kind ?? "text");
    const offered = (q.options ?? []).filter((o): o is Bi => Boolean(o?.es?.trim() && o?.en?.trim())).slice(0, 7);
    let options = offered.length >= 2 ? offered : (base?.options ?? []);
    // Several can be true at once (a pocket and a lining): keep it multi.
    if (kind === "choice" && base?.kind === "multi") kind = "multi";
    // The playbook has answers to tap for this fact; don't fall back to typing.
    if (kind === "text" && base?.options?.length && (base.kind === "choice" || base.kind === "multi")) kind = base.kind;
    // Width × height × depth only fits facts the playbook marks as such (not a garment's length and chest).
    if (kind === "dimensions" && base && base.kind !== "dimensions") kind = base.kind;
    if ((kind === "choice" || kind === "multi") && options.length < 2) kind = "text";
    if (kind !== "choice" && kind !== "multi") options = [];
    // A bare count (quantity) has no unit; a measurement always offers some.
    const countOnly = kind === "number" && base !== undefined && !base.units?.length;
    const units = (kind === "number" || kind === "dimensions") && !countOnly ? cleanUnits(q.units, base?.units) : [];

    seen.add(field);
    out.push({ field, label, question: text, kind, options, units, required: Boolean(base?.required) });
  }

  // Coverage: every required fact the owner hasn't given gets asked.
  for (const f of type.fields) {
    if (f.required && !seen.has(f.key) && !known.has(f.key)) {
      seen.add(f.key);
      out.push(fromPlaybook(f));
    }
  }

  // Too few questions (the AI proposed none): fill from the rest of the playbook.
  for (const f of type.fields) {
    if (out.length >= max) break;
    if (!seen.has(f.key) && !known.has(f.key)) {
      seen.add(f.key);
      out.push(fromPlaybook(f));
    }
  }

  // Required first, otherwise keep the order given; then cut to length.
  return [...out.filter((q) => q.required), ...out.filter((q) => !q.required)].slice(0, max);
}

function cleanUnits(offered: string[] | undefined, fallback: string[] | undefined): string[] {
  const units = (offered ?? [])
    .map((u) => (typeof u === "string" ? u.trim().slice(0, 12) : ""))
    .filter(Boolean)
    .slice(0, 5);
  return units.length ? Array.from(new Set(units)) : (fallback ?? LENGTH_UNITS);
}

/** The taxonomy as the AI reads it. */
export function taxonomyForPrompt(): string {
  return PRODUCT_TYPES.map(
    (t) =>
      `${t.id} — ${t.label.en} (${t.examples})\n${t.fields
        .map((f) => `  ${f.key}${f.required ? " [required]" : ""}: ${f.hint}`)
        .join("\n")}`,
  ).join("\n\n");
}

/**
 * How complete a listing is against what buyers of its type look for.
 * Counted on the required facts plus price, so 100% is reachable.
 */
export function completeness(draft: ListingDraft, typeId: string | null | undefined) {
  const type = productType(typeId);
  const have = new Set(draft.attributes.map((a) => a.key));
  const wanted = type.fields.filter((f) => f.required);
  const missing = wanted.filter((f) => !have.has(f.key)).map((f) => f.label);
  const priced = draft.price.amount != null;
  const total = wanted.length + 1;
  const filled = wanted.length - missing.length + (priced ? 1 : 0);
  return { filled, total, missing, priced, type };
}
