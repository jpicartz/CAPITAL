import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

import { claude, fallbackParams, modelId, upstreamStatus } from "@/lib/server/claude";
import { cleanText, fail, ok, readRequest } from "@/lib/server/guard";

/**
 * Keeps both languages of an edited listing in step. The owner edits in the
 * language they're comfortable in; this writes the other one. Takes data
 * (the edited fields), never a prompt.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BODY_BYTES = 16 * 1024;

const TranslationSchema = z.object({
  fields: z.array(z.object({ key: z.string(), text: z.string() })),
});

const SYSTEM = `You translate a small business owner's product listing between Spanish and English for online marketplaces. Translate meaning, not word for word, keeping the owner's plain, warm tone. Spanish is neutral Latin American. Do not add, remove or embellish facts: no new materials, sizes, claims or prices. Keep numbers and units as written (add an inch conversion in English only if the source already gives centimeters and it's a size). Return every input key exactly once, with its translated text.`;

export async function POST(request: Request) {
  const body = await readRequest(request, { perMinute: 20, maxBytes: MAX_BODY_BYTES });
  if (body instanceof Response) return body;
  const { from, fields } = body;
  if (from !== "es" && from !== "en") return fail(400, "Unknown language");
  if (!Array.isArray(fields) || fields.length === 0 || fields.length > 30) return fail(400, "Nothing to translate");

  const input = fields
    .map((f) => {
      const field = f as { key?: unknown; text?: unknown };
      return { key: cleanText(field.key, 40), text: typeof field.text === "string" ? field.text.trim().slice(0, 2000) : "" };
    })
    .filter((f) => f.key && f.text);
  if (input.length === 0) return fail(400, "Nothing to translate");

  const client = claude();
  if (!client) return fail(503, "AI not configured");

  const model = modelId();
  try {
    const response = await client.beta.messages.parse({
      model,
      max_tokens: 4000,
      thinking: { type: "adaptive" },
      output_config: { effort: "low", format: betaZodOutputFormat(TranslationSchema) },
      ...fallbackParams(model),
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: `Translate from ${from === "es" ? "Spanish to English" : "English to Spanish"}:\n${JSON.stringify(input)}`,
        },
      ],
    });

    if (response.stop_reason === "refusal") return fail(422, "The AI declined this text");
    const out = response.parsed_output;
    if (response.stop_reason === "max_tokens" || !out) return fail(502, "The AI response was incomplete");

    // Only keys we sent come back.
    const wanted = new Set(input.map((f) => f.key));
    const translated = Object.fromEntries(out.fields.filter((f) => wanted.has(f.key)).map((f) => [f.key, f.text]));
    return ok({ translated });
  } catch (error) {
    console.error("Translation failed:", error);
    return fail(upstreamStatus(error), "The AI could not translate");
  }
}
