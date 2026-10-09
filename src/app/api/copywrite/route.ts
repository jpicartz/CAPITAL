import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

import { claude, fallbackParams, modelId, upstreamStatus } from "@/lib/server/claude";
import { COPY_RULES } from "@/lib/server/copy";
import { cleanText, fail, rateLimited, readJson, requestAllowed } from "@/lib/server/guard";

/**
 * "Improve with AI": rewrite a product description as selling copy, in both
 * languages, from the facts already in the listing. Takes data, never a
 * prompt; the facts it may use are exactly what's sent.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BODY_BYTES = 16 * 1024;

const CopySchema = z.object({
  es: z.string().describe("The description in Spanish"),
  en: z.string().describe("The description in English"),
});

const SYSTEM = `You improve product descriptions for small-business owners selling online for the first time. Rewrite the description so it sells, in Spanish and English, using only the facts given: the title, the owner's current description, the listed details, and the business. Anything not in those facts does not exist.

${COPY_RULES}`;

export async function POST(request: Request) {
  if (!requestAllowed(request)) return fail(403, "Forbidden origin");
  if (rateLimited(request, 20)) return fail(429, "Too many requests");

  const body = await readJson(request, MAX_BODY_BYTES);
  if (body instanceof Response) return body;
  const { lang, title, description, details, category, business } = (body ?? {}) as Record<string, unknown>;

  const desc = typeof description === "string" ? description.trim().slice(0, 3000) : "";
  const name = cleanText(title, 160);
  if (!name && desc.length < 3) return fail(400, "Nothing to improve");
  const facts = Array.isArray(details) ? details.map((d) => cleanText(d, 200)).filter(Boolean).slice(0, 15) : [];
  const b = (business ?? {}) as Record<string, unknown>;

  const input = [
    `The owner writes in: ${lang === "en" ? "English" : "Spanish"}`,
    `Title: ${name}`,
    `Category: ${cleanText(category, 80) || "not given"}`,
    `Business: ${cleanText(b.name, 80) || "not given"} (${cleanText(b.type, 60) || "type not given"}), ${cleanText(b.location, 80) || "location not given"}`,
    `Details:\n${facts.length ? facts.map((f) => `- ${f}`).join("\n") : "- none listed"}`,
    `Current description:\n"""${desc || "(empty)"}"""`,
  ].join("\n");

  const client = claude();
  if (!client) {
    console.error("ANTHROPIC_API_KEY is not configured");
    return fail(503, "AI not configured");
  }

  const model = modelId();
  try {
    const response = await client.beta.messages.parse({
      model,
      max_tokens: 4000,
      thinking: { type: "adaptive" },
      output_config: { effort: "low", format: betaZodOutputFormat(CopySchema) },
      ...fallbackParams(model),
      system: SYSTEM,
      messages: [{ role: "user", content: input }],
    });

    if (response.stop_reason === "refusal") return fail(422, "The AI declined this text");
    const out = response.parsed_output;
    if (response.stop_reason === "max_tokens" || !out) return fail(502, "The AI response was incomplete");
    return Response.json({ description: out }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Copywriting failed:", error);
    return fail(upstreamStatus(error), "The AI could not write the description");
  }
}
