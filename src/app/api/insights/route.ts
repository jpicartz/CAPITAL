import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

import { InsightSchema } from "@/lib/schema";
import { claude, fastModelId, upstreamStatus } from "@/lib/server/claude";
import { cleanText, fail, rateLimited, readJson, requestAllowed } from "@/lib/server/guard";

/**
 * The note on the Resultados screen: what the period's numbers show, and one
 * thing to do about it.
 *
 * Takes the numbers already on screen (totals, per store, per product),
 * never a prompt, and no personal data. The model may only use what it is
 * given; it sees no store account and invents no figures.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MAX_BODY_BYTES = 6_000;

const SYSTEM = `You are the results coach inside CAPITAL, an app for small-business owners who are new to selling online. You get one period's numbers: visits and sales in total, by store and by product.

Write one note for the owner, in Spanish and in English:
- First, the single most useful thing the numbers show. Name the store or product and use its number.
- Then one specific thing to do next that follows from it (add a photo to the product people visit but don't buy, post the best seller on a second store, and so on).
- At most two short sentences and 45 words per language. Plain words: say "of every 100 visitors, 3 buy", never "conversion rate".
- Each product lists the stores it is already on. Never suggest posting a product on a store it is already on; suggest one it is not on, or something else.
- Use only the numbers given. Never invent a figure, a cause or a promise of results.
- Spanish is neutral Latin American and addresses the owner as "tú".`;

const count = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 && n < 1e9 ? Math.round(n) : 0;
};

function rows(value: unknown) {
  return (Array.isArray(value) ? value : [])
    .slice(0, 9)
    .map((row) => {
      const r = (row ?? {}) as Record<string, unknown>;
      const on = (Array.isArray(r.stores) ? r.stores : []).slice(0, 9).map((s) => cleanText(s, 30)).filter(Boolean);
      return { name: cleanText(r.name, 60), visits: count(r.visits), sales: count(r.sales), on };
    })
    .filter((r) => r.name);
}

export async function POST(request: Request) {
  if (!requestAllowed(request)) return fail(403, "Forbidden origin");
  if (rateLimited(request, 10)) return fail(429, "Too many requests");

  const body = await readJson(request, MAX_BODY_BYTES);
  if (body instanceof Response) return body;
  const b = (body ?? {}) as Record<string, unknown>;
  const stores = rows(b.stores);
  const products = rows(b.products);
  if (stores.length === 0) return fail(400, "No results to read");

  const client = claude();
  if (!client) {
    console.error("ANTHROPIC_API_KEY is not configured");
    return fail(503, "AI not configured");
  }

  const previous = b.previous && typeof b.previous === "object" ? (b.previous as Record<string, unknown>) : null;
  const list = (items: typeof stores) =>
    items.map((r) => `- ${r.name}: ${r.visits} visits, ${r.sales} sales${r.on.length ? ` (already on: ${r.on.join(", ")})` : ""}`).join("\n");
  const text = [
    `Period: the last ${count(b.range) || 7} days`,
    `Total: ${count(b.visits)} visits, ${count(b.sales)} sales`,
    previous ? `The same number of days before that: ${count(previous.visits)} visits, ${count(previous.sales)} sales` : "No earlier period to compare with.",
    `By store:\n${list(stores)}`,
    products.length ? `By product:\n${list(products)}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  try {
    const response = await client.beta.messages.parse({
      model: fastModelId(),
      max_tokens: 1500,
      output_config: { effort: "low", format: betaZodOutputFormat(InsightSchema) },
      system: SYSTEM,
      messages: [{ role: "user", content: text }],
    });
    if (response.stop_reason !== "end_turn" || !response.parsed_output) return fail(502, "The AI response was incomplete");
    const { es, en } = response.parsed_output.insight;
    return Response.json(
      { insight: { es: cleanText(es, 400), en: cleanText(en, 400) } },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Insight failed:", error);
    return fail(upstreamStatus(error), "The AI could not read the results");
  }
}
