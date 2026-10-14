import { z } from "zod";

/*
  The shapes Claude must return. These double as the API contract: the server
  hands them to structured outputs (so the response is guaranteed to parse),
  and the client imports the inferred types.

  Every human-facing string is bilingual so the owner can flip the whole
  screen between Spanish and English without another AI call.

  The "one of" fields are plain strings on purpose. The SDK's zod helper
  turns z.enum into description text rather than a JSON-schema enum, so the
  API only enforces "string" and a strict client-side enum then rejected the
  whole listing over one unexpected label. Accept any string here; the
  normalize functions below and the screens handle values outside the list.
*/

const Bilingual = z.object({
  es: z.string(),
  en: z.string(),
});

export const ATTRIBUTE_KEYS = [
  "material",
  "color",
  "dimensions",
  "condition",
  "quantity",
  "production_time",
  "style",
  "ingredients",
  "allergens",
] as const;

export const MISSING_FIELDS = [
  "price",
  "dimensions",
  "material",
  "quantity",
  "condition",
  "allergens",
] as const;

export const ListingDraftSchema = z.object({
  item_name: Bilingual.describe("Short everyday name, 2-4 words, e.g. 'bolso de cuero' / 'leather bag'"),
  title: Bilingual.describe("Marketplace title, under 80 characters"),
  description: Bilingual.describe("Selling copy written to the copywriting rules: hook, details, optional bullet list, closing line, parts separated by a blank line. Only true facts."),
  short_pitch: Bilingual.describe("One casual sentence a neighbor would say"),
  category: Bilingual,
  attributes: z
    .array(
      z.object({
        key: z.string().describe(`The fact's key for the product type when one is given; otherwise one of: ${ATTRIBUTE_KEYS.join(", ")}`),
        es: z.string().describe("The fact as a phrase that reads on its own: 'Talla M', not 'M'"),
        en: z.string(),
      }),
    )
    .describe("Only attributes the owner stated or the photo clearly shows"),
  tags_en: z.array(z.string()).describe("Up to 13 lowercase English search tags, each under 20 characters"),
  tags_es: z.array(z.string()).describe("Up to 8 lowercase Spanish search tags"),
  price: z.object({
    amount: z.number().nullable().describe("Only if the owner said a price, otherwise null"),
    currency: z.string().nullable().describe("ISO 4217 code, only if known"),
  }),
  missing: z
    .array(
      z.object({
        field: z.string().describe(`One of: ${MISSING_FIELDS.join(", ")}`),
        question: Bilingual.describe("A short, friendly question to the owner"),
      }),
    )
    .describe("Details a buyer needs that the owner did not give. Ask; never guess."),
  readback: Bilingual.describe("2-3 spoken sentences summarizing the listing and anything still missing"),
  photo_tip: Bilingual.describe("One practical tip to make the photo sell better"),
});

export type ListingDraft = z.infer<typeof ListingDraftSchema>;
export type MissingField = string;

export const STEP_KINDS = ["pack", "measure", "label", "dropoff", "message", "confirm"] as const;

export const ShipGuideSchema = z.object({
  steps: z.array(
    z.object({
      kind: z.string().describe(`One of: ${STEP_KINDS.join(", ")}`),
      title: Bilingual,
      detail: Bilingual.describe("1-3 short sentences, plain language"),
      checklist: z.array(Bilingual).describe("2-5 concrete items"),
      source_ids: z.array(z.string()).describe("IDs of the reference articles this step relies on"),
    }),
  ),
  buyer_message: Bilingual.describe("Short, friendly message to the buyer that the order is on its way"),
  safety_tip: Bilingual.describe("One buyer-safety or scam-awareness tip relevant to this platform"),
});

export type ShipGuide = z.infer<typeof ShipGuideSchema>;
export type StepKind = (typeof STEP_KINDS)[number];

const lower = (value: string) => value.trim().toLowerCase().replace(/[\s-]+/g, "_");

/** Lowercase the keys the screens look up, so "Material" still finds material. */
export function normalizeDraft(draft: ListingDraft): ListingDraft {
  return {
    ...draft,
    attributes: draft.attributes.map((a) => ({ ...a, key: lower(a.key) })),
    missing: draft.missing.map((m) => ({ ...m, field: lower(m.field) })),
  };
}

/** The guide must be the six steps in order; an off-list kind takes its slot's kind. */
export function normalizeGuide(guide: ShipGuide): ShipGuide {
  return {
    ...guide,
    steps: guide.steps.map((step, i) => {
      const kind = lower(step.kind);
      const known = (STEP_KINDS as readonly string[]).includes(kind);
      return { ...step, kind: known ? kind : (STEP_KINDS[i] ?? "pack") };
    }),
  };
}

/*
  The understand step, before anything is written: what kind of product this
  is, what the owner already said, and what to ask. The server checks the type
  against the taxonomy and repairs the questions (see planQuestions), so the
  "one of" fields are plain strings here too.
*/
export const UnderstandSchema = z.object({
  product_type: z.string().describe("The id of the product type that fits best"),
  item_name: Bilingual.describe("Short everyday name, 2-4 words, e.g. 'vestido de lino' / 'linen dress'"),
  known: z
    .array(
      z.object({
        field: z.string().describe("The fact's key from the product type, or 'price', 'color'"),
        es: z.string().describe("The fact as a short phrase that reads on its own, e.g. 'Talla M'"),
        en: z.string(),
      }),
    )
    .describe("Facts the owner already stated or the photo leaves no doubt about"),
  questions: z
    .array(
      z.object({
        field: z.string().describe("The fact's key from the product type, or a short snake_case key for an extra question"),
        label: Bilingual.describe("1-2 word name of the fact, e.g. 'Talla' / 'Size'"),
        question: Bilingual.describe("Short, friendly question about this specific item"),
        kind: z.string().describe("One of: choice, multi, number, dimensions, yesno, text"),
        options: z.array(Bilingual).describe("For choice and multi: 3-6 likely answers for this item, most likely first. Otherwise empty."),
        units: z.array(z.string()).describe("For number and dimensions: units to offer, the owner's usual one first. Otherwise empty."),
      }),
    )
    .describe("What a buyer still needs to know, most important first"),
});

export type UnderstandOutput = z.infer<typeof UnderstandSchema>;

/*
  Price research, as the model reports it. The server keeps only comparables
  whose URL came back from the search itself and whose currency matches, then
  computes the range on its own (see lib/pricing.ts).
*/
export const PriceResearchSchema = z.object({
  comparables: z
    .array(
      z.object({
        title: Bilingual.describe("What the listing is, under 70 characters, in Spanish and in English, e.g. 'Aros de plata 925 con turquesa' / '925 silver turquoise earrings'"),
        price: z.number().describe("The price exactly as shown in the search result"),
        currency: z.string().describe("ISO 4217 code of the price as shown"),
        store: z.string().describe("Marketplace or shop name"),
        url: z.string().describe("Exactly the URL of the search result the price came from"),
        close: z.boolean().describe("True only for the same kind of item, made the same way, of similar material and size"),
      }),
    )
    .describe("Similar products for sale right now, closest first"),
  suggested: z.number().nullable().describe("One price near the middle of the close comparables; null with fewer than three"),
  note: Bilingual.describe("1-2 short sentences for the owner: where these prices come from and why the suggestion sits where it does"),
});

export type PriceResearchOutput = z.infer<typeof PriceResearchSchema>;

/** One observation and one next step, from the numbers on the Resultados screen. */
export const InsightSchema = z.object({
  insight: Bilingual.describe("At most two short sentences: what the numbers show, then one thing to do next"),
});
