import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

import { ListingDraftSchema, normalizeDraft } from "@/lib/schema";
import { claude, fallbackParams, modelId, upstreamStatus } from "@/lib/server/claude";
import { COPY_RULES } from "@/lib/server/copy";
import { cleanText, fail, rateLimited, readJson, requestAllowed } from "@/lib/server/guard";

/**
 * The listening agent: photo + the owner's own words -> one master listing.
 *
 * Takes data ({image, transcript, profile}), never a prompt. The image must be
 * a base64 JPEG; URL image sources are refused so this key can't be made to
 * fetch arbitrary URLs.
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
- tags_en: buyer search phrases a shopper would actually type, lowercase, under 20 characters each.

${COPY_RULES}`;

export async function POST(request: Request) {
  if (!requestAllowed(request)) return fail(403, "Forbidden origin");
  if (rateLimited(request, 12)) return fail(429, "Too many requests");

  const body = await readJson(request, MAX_BODY_BYTES);
  if (body instanceof Response) return body;
  const { image, transcript, profile } = (body ?? {}) as Record<string, unknown>;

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
              text: `${business}\n\nWhat the owner said about the item:\n"""${words}"""`,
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
      { draft: normalizeDraft(response.parsed_output), model: response.model, ms: Date.now() - started },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Listing generation failed:", error);
    return fail(upstreamStatus(error), "The AI could not build the listing");
  }
}
