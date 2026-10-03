import { z } from "zod";

/*
  The shapes Claude must return. These double as the API contract: the server
  hands them to structured outputs (so the response is guaranteed to parse),
  and the client imports the inferred types.

  Every human-facing string is bilingual so the owner can flip the whole
  screen between Spanish and English without another AI call.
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
] as const;

export const MISSING_FIELDS = [
  "price",
  "dimensions",
  "material",
  "quantity",
  "condition",
] as const;

export const ListingDraftSchema = z.object({
  item_name: Bilingual.describe("Short everyday name, 2-4 words, e.g. 'bolso de cuero' / 'leather bag'"),
  title: Bilingual.describe("Marketplace title, under 80 characters"),
  description: Bilingual.describe("50-90 words, plain and warm, only facts the owner said or the photo clearly shows"),
  short_pitch: Bilingual.describe("One casual sentence a neighbor would say"),
  category: Bilingual,
  attributes: z
    .array(
      z.object({
        key: z.enum(ATTRIBUTE_KEYS),
        es: z.string(),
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
        field: z.enum(MISSING_FIELDS),
        question: Bilingual.describe("A short, friendly question to the owner"),
      }),
    )
    .describe("Details a buyer needs that the owner did not give. Ask; never guess."),
  readback: Bilingual.describe("2-3 spoken sentences summarizing the listing and anything still missing"),
  photo_tip: Bilingual.describe("One practical tip to make the photo sell better"),
});

export type ListingDraft = z.infer<typeof ListingDraftSchema>;
export type AttributeKey = (typeof ATTRIBUTE_KEYS)[number];
export type MissingField = (typeof MISSING_FIELDS)[number];

export const STEP_KINDS = ["pack", "measure", "label", "dropoff", "message", "confirm"] as const;

export const ShipGuideSchema = z.object({
  steps: z.array(
    z.object({
      kind: z.enum(STEP_KINDS),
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
