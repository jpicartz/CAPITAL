import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { BetaMessageParam } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { z } from "zod";

import { ARTICLES } from "@/lib/knowledge";
import { PLATFORMS } from "@/lib/platforms";
import { claude, fallbackParams, modelId, upstreamStatus } from "@/lib/server/claude";
import { cleanText, fail, rateLimited, readJson, requestAllowed } from "@/lib/server/guard";
import { isPlatformId } from "@/lib/types";

/**
 * "Help me": short answers for owners who don't understand something, in
 * their language, grounded in the same seller-help summaries the shipping
 * guide uses. Takes data (a question, recent turns, and what screen the owner
 * is on), never a prompt; the system prompt is built here.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BODY_BYTES = 16 * 1024;

const HelpAnswerSchema = z.object({
  answer: z.string().describe("Plain-language answer, at most about 80 words"),
  source_ids: z.array(z.string()).describe("IDs of the reference articles the answer relies on; empty if none"),
  follow_ups: z.array(z.string()).describe("Two short follow-up questions the owner might ask next"),
});

const APP_GUIDE = `How CAPITAL works (the app the owner is using):
- Home: shortcuts to list a product, see products and orders, and the owner's sales channels.
- List a product: take one photo and describe the item in your own words (type or tap Dictate). CAPITAL works out what kind of product it is and asks a few quick questions a buyer of that product would ask (size, material, ingredients...), mostly answered with a tap; any of them can be skipped. Then it writes the listing from the photo, the description and the answers. It never guesses a fact or the price. The owner reviews and taps "Looks good" before anything is posted.
- Research prices: on the price question (and in Edit, and on a product's page) the "Research prices" button searches the web for similar products for sale today and shows their prices with links, a suggested price, and a check of whether that price covers the owner's materials, time and store fee. These are asking prices, not sales, and the owner always decides the price.
- Choosing stores: one listing is adapted to each store. Connected stores (Shopify, Etsy, eBay, Mercado Libre) get a draft automatically (simulated in this demo). Guided stores (Facebook Marketplace, Instagram, Whatnot) have no posting API, so CAPITAL shows each field to copy and paste, on this phone or another device via a QR code.
- Food delivery (Uber Eats, DoorDash) are guided too: CAPITAL prepares the menu item (name, description, price, menu section, ingredients and allergens, which are never guessed). A delivery order isn't shipped: the owner prepares it, taps "Ready for pickup" in the platform's app and hands it to the courier.
- Editing a product: open it and tap Edit. The owner changes the text in their own language and CAPITAL updates the other language. Photo, price and details can change too. Delete removes the product (it asks first); the small x on a store row takes it off just that store.
- Sell online: set up which stores to use.
- Orders: when something sells, a step-by-step shipping guide (pack, measure, label, drop off, message the buyer, mark as shipped), with sources. Buying labels, adding the tracking number and marking the order shipped happen in the store's own admin (for example Shopify > Orders); CAPITAL walks the owner through it but does not hold tracking numbers itself.
- Results: visits, sales and money in for the last 7 or 30 days, by day, by store and by product, with a short note on what the numbers show. In this demo the figures are sample data, not read from the stores.
- My business: the owner's profile (name, what they sell, location, language); on a phone it is inside Settings. Settings: language, currency, log out.
Publishing, sales, shipping labels and the Results figures are simulated in this pitch demo.`;

const SYSTEM = `You are the "Help me" assistant inside CAPITAL, an app for small-business owners who have never sold online. Many are older, or more comfortable in Spanish than English. Answer the owner's question so they can act on it right now.

- Reply in the owner's language (given below), in plain, warm words, at most about 80 words. Spanish is neutral Latin American and always addresses the owner as "tú" (never "usted" or "vos"). No jargon; if you must use a term like "tracking number", explain it in the same sentence. No lists longer than three items, no markdown headings.
- Platform rules, deadlines, label availability and fees: use only the reference articles. If they don't cover it, say you're not sure and suggest the store's official help center. Never invent fees, prices, deadlines or rules.
- Questions about using the app: use the app guide.
- Pricing questions: help them think it through (cost of materials, time, what similar items sell for, shipping) and point them to "Research prices", but never name a specific price for their product yourself.
- No legal, tax or medical advice; suggest asking a local advisor.
- If the question has nothing to do with their business or selling, say kindly that you can help with selling online and the app.
- follow_ups: two short questions in the owner's language that they might ask next.

${APP_GUIDE}

Reference articles:
${ARTICLES.map((a) => `<article id="${a.id}" platform="${a.platform}" title="${a.title}">\n${a.summary}\n</article>`).join("\n")}`;

const knownIds = new Set(ARTICLES.map((a) => a.id));

export async function POST(request: Request) {
  if (!requestAllowed(request)) return fail(403, "Forbidden origin");
  if (rateLimited(request, 20)) return fail(429, "Too many requests");

  const body = await readJson(request, MAX_BODY_BYTES);
  if (body instanceof Response) return body;
  const { question, history, context, lang } = (body ?? {}) as Record<string, unknown>;

  const q = cleanText(question, 500);
  if (q.length < 2) return fail(400, "Ask a question first");
  const language = lang === "en" ? "English" : "Spanish";

  // Earlier turns: text only, capped, and forced to alternate user/assistant
  // starting with the user, which the API requires.
  const turns: BetaMessageParam[] = [];
  if (Array.isArray(history)) {
    for (const turn of history.slice(-6)) {
      const t = turn as { role?: unknown; text?: unknown };
      const role = t.role === "assistant" ? "assistant" : t.role === "user" ? "user" : null;
      const text = cleanText(t.text, 700);
      if (!role || !text) continue;
      const expected = turns.length % 2 === 0 ? "user" : "assistant";
      if (role === expected) turns.push({ role, content: text });
    }
    if (turns.length % 2 === 1) turns.pop();
  }

  const c = (context ?? {}) as Record<string, unknown>;
  const platform = isPlatformId(c.platform) ? PLATFORMS.find((p) => p.id === c.platform)?.name : undefined;
  const where = [
    `Owner's language: ${language}`,
    `Screen: ${cleanText(c.screen, 30) || "home"}`,
    platform && `Store: ${platform}`,
    cleanText(c.item, 120) && `Product: ${cleanText(c.item, 120)}`,
    cleanText(c.step, 80) && `Step: ${cleanText(c.step, 80)}`,
    cleanText(c.location, 80) && `Owner's location: ${cleanText(c.location, 80)}`,
    cleanText(c.business, 80) && `Business: ${cleanText(c.business, 80)}`,
  ]
    .filter(Boolean)
    .join("\n");

  const client = claude();
  if (!client) {
    console.error("ANTHROPIC_API_KEY is not configured");
    return fail(503, "AI not configured");
  }

  const model = modelId();
  try {
    const response = await client.beta.messages.parse({
      model,
      max_tokens: 3000,
      thinking: { type: "adaptive" },
      output_config: { effort: "low", format: betaZodOutputFormat(HelpAnswerSchema) },
      ...fallbackParams(model),
      system: SYSTEM,
      messages: [...turns, { role: "user", content: `${where}\n\nQuestion: ${q}` }],
    });

    if (response.stop_reason === "refusal") return fail(422, "The AI declined this question");
    const out = response.parsed_output;
    if (response.stop_reason === "max_tokens" || !out) return fail(502, "The AI response was incomplete");

    return Response.json(
      {
        answer: out.answer,
        source_ids: out.source_ids.filter((id) => knownIds.has(id)),
        follow_ups: out.follow_ups.slice(0, 2),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Help answer failed:", error);
    return fail(upstreamStatus(error), "The AI could not answer");
  }
}
