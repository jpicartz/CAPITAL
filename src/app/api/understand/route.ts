import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

import { PRODUCT_TYPE_IDS, planQuestions, taxonomyForPrompt, type Understanding } from "@/lib/productTypes";
import { UnderstandSchema } from "@/lib/schema";
import { claude, fastModelId, upstreamStatus } from "@/lib/server/claude";
import { cleanText, fail, rateLimited, readJson, requestAllowed } from "@/lib/server/guard";

/**
 * The first look: photo + the owner's words -> what kind of product this is,
 * what was already said, and the few questions a buyer of that kind of
 * product would still ask. Nothing is written yet.
 *
 * The AI chooses the type and words the questions for this item; the
 * playbook in productTypes.ts decides what must be covered.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BODY_BYTES = 2_500_000;

const SYSTEM = `You are the first step inside CAPITAL, an app that helps small-business owners who have never sold online. The owner photographed one item and described it, often in Spanish. Before the listing is written, work out what kind of product it is, what the owner already told us, and which few facts a buyer of this kind of product still needs.

Product types, and the facts buyers need for each (key: meaning):

${taxonomyForPrompt()}

What to return:
- product_type: the id that fits best. Use "other" only when nothing else fits.
- known: every fact from that type's list that the owner's words state, or that the photo leaves no doubt about (color, visible features such as a buckle or a strap). Use the fact's key as "field". Also include "color" when visible, and "price" if the owner said a price. An approximate or partial measurement (only the height, "about 30 by 25") or quantity counts as known; do not ask for more precision. Each value is a short phrase that reads on its own ("Talla M", "30 × 25 cm", "3 disponibles"), with numbers as digits.
- questions: the facts from that type's list that are NOT known, most important to a buyer first, at most 4. Required facts come first. You may add one question outside the list when this specific item clearly needs it (for a necklace: whether the chain is included).
  - Word each question for this exact item ("¿De qué tela es el vestido?"), short and friendly, addressing the owner as "tú" in neutral Latin American Spanish, and in natural English.
  - kind: "choice" (pick one), "multi" (pick several), "number" (one measurement or count), "dimensions" (width × height × depth), "yesno", or "text" (anything else).
  - options: for choice and multi, 3 to 6 likely answers for THIS item, the most likely first, each 1 to 3 words. Read the photo to make them fit (for a ring, ring sizes; for shoes, shoe sizes). Do not include "other" or "I don't know"; the app adds those.
  - units: for number and dimensions, the units to offer. Centimeters before inches unless the owner is in the United States.

Rules:
- Never ask about something the owner already said or the photo plainly shows.
- Never ask for the price; the app asks for it itself.
- File each known fact under the key it answers. Something the owner said that fits none of the type's keys (it has pockets, it is fresh for summer) gets its own short key ("pockets", "season"); never put it under a key it does not answer, such as "care" or "fit".
- A fact is "known" only when what the owner said actually answers it. "Fresh for summer" does not say what fabric a dress is, so its material is not known: ask. "Handmade" does not say what metal earrings are. A color is not a material. When in doubt, it is not known, and you ask.
- Never guess a fact into "known". Material, size, ingredients and condition come from the owner's words unless the photo leaves no doubt. A metal's color is not its material: silver-colored is not "silver". "quantity" is how many the owner has to sell, and is known only if the owner said it; never count items in the photo.
- Prefer "choice" with options over "text" whenever the likely answers can be listed (material, fabric, size, condition): the owner answers with one tap.
- Only ask what changes a buyer's decision. Fewer good questions beat more.`;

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
    `Sells: ${cleanText(p.businessType, 60) || "unknown"}`,
    `Location: ${cleanText(p.location, 80) || "unknown"}`,
    `Owner's language: ${p.language === "en" ? "English" : "Spanish"}`,
  ].join("\n");

  const client = claude();
  if (!client) {
    console.error("ANTHROPIC_API_KEY is not configured");
    return fail(503, "AI not configured");
  }

  const model = fastModelId();
  const started = Date.now();

  try {
    const response = await client.beta.messages.parse({
      model,
      max_tokens: 3000,
      // No thinking here: this is a quick classification, and the wait sits
      // in front of the owner before a single question shows.
      output_config: { effort: "low", format: betaZodOutputFormat(UnderstandSchema) },
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } },
            { type: "text", text: `${business}\n\nWhat the owner said about the item:\n"""${words}"""` },
          ],
        },
      ],
    });

    if (response.stop_reason === "refusal") return fail(422, "The AI declined this item");
    if (response.stop_reason === "max_tokens" || !response.parsed_output) {
      console.error("Understand output incomplete:", response.stop_reason);
      return fail(502, "The AI response was incomplete");
    }

    const out = response.parsed_output;
    const type = out.product_type.trim().toLowerCase().replace(/[\s-]+/g, "_");
    const productType = PRODUCT_TYPE_IDS.includes(type) ? type : "other";
    const known = out.known
      .map((k) => ({ field: k.field.trim().toLowerCase().replace(/[\s-]+/g, "_"), es: k.es.trim(), en: k.en.trim() }))
      .filter((k) => k.field && k.es && k.en);
    const knownFields = new Set(known.map((k) => k.field));

    const understanding: Understanding = {
      productType,
      itemName: out.item_name,
      known: known.filter((k) => k.field !== "price"),
      questions: planQuestions(productType, knownFields, out.questions),
      priceKnown: knownFields.has("price"),
    };

    return Response.json(
      { understanding, model: response.model, ms: Date.now() - started },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Understand failed:", error);
    return fail(upstreamStatus(error), "The AI could not read the item");
  }
}
