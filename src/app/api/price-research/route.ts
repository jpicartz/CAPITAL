import type Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

import { summarize, type PriceComparable, type PriceResearch } from "@/lib/pricing";
import { PRODUCT_TYPE_IDS, productType } from "@/lib/productTypes";
import { PriceResearchSchema } from "@/lib/schema";
import { claude, fallbackParams, modelId, upstreamStatus } from "@/lib/server/claude";
import { cleanText, fail, rateLimited, readJson, requestAllowed } from "@/lib/server/guard";

/**
 * Price research: Claude searches the web for similar products on sale right
 * now and reports the prices it saw, with links.
 *
 * Takes data (item name, type, facts, location, stores, currency), never a prompt.
 *
 * What the code guarantees, whatever the model writes:
 * - a comparable is kept only if its URL is one the search actually returned
 *   in this request, so links can't be invented;
 * - only prices in the requested currency are kept (nothing is converted);
 * - the range and typical price are computed here from what was kept.
 * These are asking prices from live listings, not sold prices; the screen
 * says so.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BODY_BYTES = 8_000;
const MAX_SEARCHES = 3;

const SYSTEM = `You research asking prices for a small-business owner who is pricing one product. Search the web for similar products that are for sale right now. One or two searches is usually enough; three at most.

Where to look depends on the price currency:
- The owner's local currency: the marketplaces and maker shops buyers in the owner's country use (Mercado Libre, local shops), searched in their language.
- US dollars, or another currency that is not the local one: the owner is pricing for buyers abroad. Search international marketplaces and maker shops that list in that currency (Etsy, eBay, independent shops), in English.
- When the owner's stores are given, prefer the ones on that list.

Rules:
- Report only listings whose price you saw in a search result. Never estimate, convert or invent a price.
- Never invent or change a URL. "url" is exactly the URL of the search result the price came from. A marketplace's results page is fine when that is where the price was shown.
- Keep to prices shown in the requested currency. Do not convert from another currency. If prices in that currency are rare, return the few you found rather than filling the list.
- Skip wholesale and bulk sellers (Alibaba, AliExpress, Temu, DHgate), ads, price-comparison pages, and listings marked out of stock.
- Return 4 to 8 comparables, the closest first. "close" is true only for the same kind of item, made the same way (handmade against handmade), of similar material and size.
- "suggested": one price in the requested currency near the middle of the close comparables. Null if you found fewer than three comparables.
- "note": for the owner, at most two short sentences and 40 words in each language, plain words. Say where these prices come from and why the suggestion sits where it does. Don't repeat the price range, and don't name a second price: the screen shows the numbers. Spanish is neutral Latin American and addresses the owner as "tú".`;

/** Same listing, however the link was written: host without www, path without a trailing slash. */
function linkKey(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return `${u.hostname.replace(/^www\./, "").toLowerCase()}${u.pathname.replace(/\/+$/, "")}`;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  if (!requestAllowed(request)) return fail(403, "Forbidden origin");
  if (rateLimited(request, 6)) return fail(429, "Too many requests");

  const body = await readJson(request, MAX_BODY_BYTES);
  if (body instanceof Response) return body;
  const { item, location, currency, stores } = (body ?? {}) as Record<string, unknown>;

  const i = (item ?? {}) as Record<string, unknown>;
  const name = cleanText(i.name, 80);
  if (name.length < 2) return fail(400, "An item name is required");
  const type = productType(PRODUCT_TYPE_IDS.includes(String(i.typeId)) ? String(i.typeId) : "other");
  const facts = (Array.isArray(i.facts) ? i.facts : []).slice(0, 12).map((f) => cleanText(f, 100)).filter(Boolean);
  if (typeof currency !== "string" || !/^[A-Z]{3}$/.test(currency)) return fail(400, "A currency is required");
  const where = cleanText(location, 80);
  const sellsOn = (Array.isArray(stores) ? stores : []).slice(0, 9).map((s) => cleanText(s, 30)).filter(Boolean);

  const client = claude();
  if (!client) {
    console.error("ANTHROPIC_API_KEY is not configured");
    return fail(503, "AI not configured");
  }

  const model = modelId();
  const started = Date.now();
  const messages: Anthropic.Beta.BetaMessageParam[] = [
    {
      role: "user",
      content: [
        `Product: ${name}`,
        `Kind of product: ${type.label.en}`,
        facts.length ? `What is known about it:\n${facts.map((f) => `- ${f}`).join("\n")}` : "",
        `Owner's location: ${where || "unknown"}`,
        sellsOn.length ? `Owner's stores: ${sellsOn.join(", ")}` : "",
        `Price currency: ${currency}`,
      ]
        .filter(Boolean)
        .join("\n"),
    },
  ];

  try {
    // Every URL the search returned in this request: the only links a comparable may use.
    const seen = new Set<string>();
    let response;
    for (let turn = 0; turn < 3; turn++) {
      response = await client.beta.messages.parse({
        model,
        max_tokens: 6000,
        thinking: { type: "adaptive" },
        output_config: { effort: "low", format: betaZodOutputFormat(PriceResearchSchema) },
        ...fallbackParams(model),
        system: SYSTEM,
        // The plain search tool on purpose: its results come back as blocks we can read the URLs from.
        // No user_location: the API rejects several of our owners' countries (UY among them), so the
        // country goes in the message and the model searches accordingly.
        tools: [{ type: "web_search_20250305", name: "web_search", max_uses: MAX_SEARCHES }],
        messages,
      });
      for (const block of response.content) {
        // A failed search carries an error object here instead of a list of results.
        if (block.type === "web_search_tool_result" && Array.isArray(block.content)) {
          for (const result of block.content) {
            const key = linkKey(result.url);
            if (key) seen.add(key);
          }
        }
      }
      // A long search turn can pause; sending it back as-is resumes it.
      if (response.stop_reason !== "pause_turn") break;
      messages.push({ role: "assistant", content: response.content as Anthropic.Beta.BetaContentBlockParam[] });
    }

    if (!response || response.stop_reason === "refusal") return fail(422, "The AI declined this item");
    if (response.stop_reason !== "end_turn" || !response.parsed_output) {
      console.error("Price research incomplete:", response.stop_reason);
      return fail(502, "The AI response was incomplete");
    }

    const out = response.parsed_output;
    const taken = new Set<string>();
    const comparables: PriceComparable[] = [];
    for (const c of out.comparables) {
      const key = linkKey(c.url);
      const title = { es: cleanText(c.title.es, 140), en: cleanText(c.title.en, 140) };
      if (!key || !seen.has(key) || !title.es || !title.en) continue;
      if (c.currency.trim().toUpperCase() !== currency) continue;
      if (!Number.isFinite(c.price) || c.price <= 0) continue;
      // One results page can show several listings; the same listing twice is a repeat.
      const id = `${key}|${title.en.toLowerCase()}`;
      if (taken.has(id)) continue;
      taken.add(id);
      comparables.push({ title, price: c.price, store: cleanText(c.store, 40), url: c.url, close: c.close });
      if (comparables.length === 8) break;
    }

    const research: PriceResearch = {
      currency,
      comparables,
      ...summarize(comparables, out.suggested),
      note: { es: cleanText(out.note.es, 400), en: cleanText(out.note.en, 400) },
      searchedAt: Date.now(),
      source: "ai",
    };

    return Response.json(
      { research, model: response.model, ms: Date.now() - started, dropped: out.comparables.length - comparables.length },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Price research failed:", error);
    return fail(upstreamStatus(error), "The AI could not research prices");
  }
}
