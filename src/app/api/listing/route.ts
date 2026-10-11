import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

import { PRODUCT_TYPE_IDS, productType } from "@/lib/productTypes";
import { ListingDraftSchema, normalizeDraft, type ListingDraft } from "@/lib/schema";
import { claude, fallbackParams, modelId, upstreamStatus } from "@/lib/server/claude";
import { COPY_RULES } from "@/lib/server/copy";
import { cleanText, fail, rateLimited, readJson, requestAllowed } from "@/lib/server/guard";

/**
 * The listening agent: photo + the owner's own words -> one master listing.
 *
 * Takes data ({image, transcript, profile, interview}), never a prompt. The
 * image must be a base64 JPEG; URL image sources are refused so this key
 * can't be made to fetch arbitrary URLs.
 *
 * `interview` is what the owner answered on the questions screen: the product
 * type, their answers, what they skipped and the price they set. Those answers
 * count as the owner's own words.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// A 1280px JPEG at q0.82 is ~150-450 KB; base64 adds a third.
const MAX_BODY_BYTES = 2_500_000;

const SYSTEM = `You are the listening agent inside CAPITAL, an app that helps small-business owners who have never sold online. The owner photographed one item and described it out loud, in their own words, often in Spanish. Turn that into one honest marketplace listing whose description actually helps it sell.

Rules that matter more than polish:
- Use only what the owner said and what the photo plainly shows. Color, shape and visible features are fine to read from the photo. Materials, dimensions, price, quantity, production time and condition come from the owner's words, unless the photo leaves no doubt.
- Never invent a price, a size, a material, a brand, a certification or a claim like "genuine", "premium" or "best". If the owner did not say the price, set price.amount to null and ask for it in "missing". Do the same for anything else a buyer would need.
- If the owner said a price, record it and its currency. Use the currency the owner named ("dólares" is USD; "pesos" in Uruguay is UYU). If they gave a number with no currency, use the owner's preferred currency.
- Titles, the short pitch and the read-back stay plain and warm. The description follows the copywriting rules below.
- Every bilingual field needs natural Spanish (neutral Latin American, addressing the owner as "tú") and natural English. Translate meaning, not word for word.
- "readback" is spoken aloud to the owner by a phone voice. Write it as speech: start with what the listing says, end by naming what is still missing. No lists, no symbols.
- Food: ingredients and allergens come only from the owner. Record them as attributes ("ingredients", "allergens") when said; if the item is food and allergens weren't mentioned, ask in "missing" with field "allergens".
- Ask at most two questions in "missing", most important first. Price comes first when it is missing. Approximate measurements or quantities the owner gave count as given; do not ask for more precision.
- When the message includes the owner's answers to follow-up questions, they are the owner's own words: use every one of them. Give each answered fact its own attribute, with the fact's key as "key", and work the ones buyers care most about into the description. The owner was already asked what a buyer needs, so "missing" may then contain only "price" (when no price was given) and, for food, "allergens". Never ask again about something the owner skipped.
- Each attribute reads on its own in both languages ("Talla M", not "M"; "Sin níquel", not "Sí"). State a yes or no answer as a plain fact ("Viene sin marco"). Use a product-type key only for the fact it names; any other fact the owner gave gets its own short snake_case key ("pockets", "buckle").
- Never name the owner or the business in the title or description. When the owner makes it themselves, say so in their own voice, first person ("Lo hago a mano", "I make each one by hand"). Don't assume the owner's gender: write "yo misma" or "yo mismo" only if the owner's own words did.
- tags_en: buyer search phrases a shopper would actually type, lowercase, under 20 characters each.

${COPY_RULES}`;

interface Asked {
  text: string;
  price: { amount: number; currency: string } | null;
}

/** The questions-screen answers, as a block of text for the model. Null when there was no interview. */
function readInterview(value: unknown): Asked | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const typeId = PRODUCT_TYPE_IDS.includes(String(v.productType)) ? String(v.productType) : null;
  if (!typeId) return null;
  const type = productType(typeId);

  const answers = (Array.isArray(v.answers) ? v.answers : [])
    .slice(0, 10)
    .map((a) => {
      const r = (a ?? {}) as Record<string, unknown>;
      return { field: cleanText(r.field, 40), label: cleanText(r.label, 60), answer: cleanText(r.answer, 300) };
    })
    .filter((a) => a.field && a.answer);
  const skipped = (Array.isArray(v.skipped) ? v.skipped : []).slice(0, 10).map((f) => cleanText(f, 40)).filter(Boolean);
  const known = (Array.isArray(v.known) ? v.known : [])
    .slice(0, 12)
    .map((k) => {
      const r = (k ?? {}) as Record<string, unknown>;
      return { field: cleanText(r.field, 40), fact: cleanText(r.fact, 120) };
    })
    .filter((k) => k.field && k.fact && k.field !== "price");

  const rawPrice = (v.price ?? {}) as Record<string, unknown>;
  const amount = Number(rawPrice.amount);
  const price =
    Number.isFinite(amount) && amount > 0 && amount < 1e9 && /^[A-Z]{3}$/.test(String(rawPrice.currency))
      ? { amount, currency: String(rawPrice.currency) }
      : null;

  const lines = [
    `Product type: ${type.id} (${type.label.en})`,
    `Buyers of this type care most about: ${type.copyFocus}.`,
    `Attribute keys for this type: ${type.fields.map((f) => f.key).join(", ")} (also color, and any other fact the owner gave).`,
  ];
  if (known.length) {
    lines.push(
      "",
      "Facts already recognized from the owner's words and the photo (key: fact). Keep each one that the words or the photo support, as an attribute under the same key:",
      ...known.map((k) => `- ${k.field}: ${k.fact}`),
    );
  }
  if (answers.length) {
    lines.push("", "The owner's answers to follow-up questions:", ...answers.map((a) => `- ${a.field}${a.label ? ` (${a.label})` : ""}: ${a.answer}`));
  }
  if (skipped.length) lines.push("", `The owner skipped: ${skipped.join(", ")}`);
  if (price) lines.push("", `Price the owner set: ${price.amount} ${price.currency}`);
  return { text: lines.join("\n"), price };
}

/** What the code guarantees after an interview, whatever the model wrote. */
function settle(draft: ListingDraft, asked: Asked | null): ListingDraft {
  if (!asked) return draft;
  const allowed = (field: string) => (field === "price" && !asked.price) || field === "allergens";
  return {
    ...draft,
    price: asked.price ?? draft.price,
    missing: draft.missing.filter((m) => allowed(m.field)),
  };
}

export async function POST(request: Request) {
  if (!requestAllowed(request)) return fail(403, "Forbidden origin");
  if (rateLimited(request, 12)) return fail(429, "Too many requests");

  const body = await readJson(request, MAX_BODY_BYTES);
  if (body instanceof Response) return body;
  const { image, transcript, profile, interview } = (body ?? {}) as Record<string, unknown>;

  if (typeof image !== "string" || !/^[A-Za-z0-9+/=]+$/.test(image.slice(0, 200))) {
    return fail(400, "A JPEG photo is required");
  }
  const words = cleanText(transcript, 2000);
  if (words.length < 3) return fail(400, "Describe the item first");

  const p = (profile ?? {}) as Record<string, unknown>;
  const business = [
    `Business: ${cleanText(p.businessName, 80) || "unknown"}`,
    `Sells: ${cleanText(p.businessType, 60) || "unknown"}`,
    `Location: ${cleanText(p.location, 80) || "unknown"}`,
    `Owner's language: ${p.language === "en" ? "English" : "Spanish"}`,
    `Owner's preferred currency: ${/^[A-Z]{3}$/.test(String(p.currency)) ? p.currency : "not set"}`,
  ].join("\n");

  const asked = readInterview(interview);

  const client = claude();
  if (!client) {
    console.error("ANTHROPIC_API_KEY is not configured");
    return fail(503, "AI not configured");
  }

  const model = modelId();
  const started = Date.now();

  try {
    const response = await client.beta.messages.parse({
      model,
      max_tokens: 6000, // adaptive thinking and the JSON share this
      thinking: { type: "adaptive" },
      output_config: { effort: "low", format: betaZodOutputFormat(ListingDraftSchema) },
      ...fallbackParams(model),
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } },
            {
              type: "text",
              text: `${business}\n\nWhat the owner said about the item:\n"""${words}"""${asked ? `\n\n${asked.text}` : ""}`,
            },
          ],
        },
      ],
    });

    if (response.stop_reason === "refusal") return fail(422, "The AI declined this item");
    if (response.stop_reason === "max_tokens" || !response.parsed_output) {
      console.error("Listing output incomplete:", response.stop_reason);
      return fail(502, "The AI response was incomplete");
    }

    return Response.json(
      { draft: settle(normalizeDraft(response.parsed_output), asked), model: response.model, ms: Date.now() - started },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Listing generation failed:", error);
    return fail(upstreamStatus(error), "The AI could not build the listing");
  }
}
