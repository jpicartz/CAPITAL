import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

import { articlesFor } from "@/lib/knowledge";
import { isDelivery, platformMeta } from "@/lib/platforms";
import { ShipGuideSchema, normalizeGuide } from "@/lib/schema";
import { claude, fallbackParams, modelId, upstreamStatus } from "@/lib/server/claude";
import { cleanText, fail, rateLimited, readJson, requestAllowed } from "@/lib/server/guard";
import { isPlatformId } from "@/lib/types";

/**
 * The fulfillment guide: a sold item -> step-by-step shipping instructions,
 * grounded in the platform's own seller-help articles (lib/knowledge.ts).
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BODY_BYTES = 8 * 1024;

const SHIPPING_STEPS = `Return exactly six steps, in this order and with these kinds: pack, measure, label, dropoff, message, confirm.
- pack: protect this specific item, based on what it is made of.
- measure: weigh and measure the packed box, and why it matters for the label.
- label: how to get the label on this platform from the owner's country.
- dropoff: where to take the package and any deadline the articles state.
- message: telling the buyer it is on its way (the app shows the drafted message separately).
- confirm: marking the order shipped / adding tracking on this platform.`;

/*
  Food delivery has nothing to ship: a courier picks the order up. The six
  step kinds are kept (the screens key icons off them) but mean the delivery
  version of each step.
*/
const DELIVERY_STEPS = `This is a food-delivery order: a courier collects it from the owner. There is no shipping label, box measuring or post office. Return exactly six steps, in this order and with these kinds:
- pack: prepare the food and pack it so it travels well (sealed containers, hot and cold kept apart). Common-sense food handling is fine here; do not invent platform rules.
- measure: check the order before closing the bag: every item, any customizations and allergy notes.
- label: mark the order ready in the platform's app, as the articles describe, and what that does.
- dropoff: have it waiting and hand it to the courier; make sure it goes with the right order.
- message: a short note to the customer (the app shows the drafted message separately).
- confirm: how to see in the platform's app that the courier picked it up.
Never mention shipping labels, tracking numbers or carriers.`;

function systemPrompt(delivery: boolean) {
  return `You are the fulfillment guide inside CAPITAL. An owner who has never ${delivery ? "handled a delivery-app order" : "shipped an online order"} just made a sale. Walk them through it, one small step at a time, in plain words a first-time seller understands.

Ground every instruction in the reference articles provided. They are summaries of the platform's official seller help. If an article says a feature is only available in certain countries and the owner is elsewhere, say what to do instead (for example: buy postage from a local carrier, then add the tracking number). Do not state platform rules, deadlines or prices that are not in the articles. Never quote shipping prices.

${delivery ? DELIVERY_STEPS : SHIPPING_STEPS}

For each step, list in source_ids the IDs of the articles it relies on (only IDs from the list). Keep it short: detail is one or two sentences, and the checklist has 2-4 physical, concrete actions.

safety_tip is about protecting the seller from scams or mistakes (for example: ${delivery ? "hand the order only to the courier collecting that order" : "only ship to the address on the order, keep proof of drop-off"}), not about packing. Spanish is neutral Latin American addressing the owner as "tú". buyer_message is written in the buyer's language first (the "es" or "en" field matching the buyer), and both fields must be filled.`;
}

export async function POST(request: Request) {
  if (!requestAllowed(request)) return fail(403, "Forbidden origin");
  if (rateLimited(request, 12)) return fail(429, "Too many requests");

  const body = await readJson(request, MAX_BODY_BYTES);
  if (body instanceof Response) return body;
  const { platform, item, sale, profile } = (body ?? {}) as Record<string, unknown>;

  if (!isPlatformId(platform)) return fail(400, "Unknown platform");
  const i = (item ?? {}) as Record<string, unknown>;
  const s = (sale ?? {}) as Record<string, unknown>;
  const p = (profile ?? {}) as Record<string, unknown>;

  const delivery = isDelivery(platform);
  const articles = articlesFor(platform, delivery);
  const knownIds = new Set(articles.map((a) => a.id));
  const reference = articles
    .map((a) => `<article id="${a.id}" title="${a.title}">\n${a.summary}\n</article>`)
    .join("\n\n");

  const facts = [
    `Platform: ${platformMeta(platform).name}`,
    `Item: ${cleanText(i.name, 120)}`,
    `What it's made of / details: ${cleanText(i.details, 400) || "not stated"}`,
    `Owner's location: ${cleanText(p.location, 80) || "unknown"}`,
    `Buyer: ${cleanText(s.buyerName, 60)}, ${cleanText(s.buyerCity, 60)}, ${cleanText(s.buyerCountry, 60)}`,
    `Order number: ${cleanText(s.orderNumber, 20)}`,
    `Owner's business: ${cleanText(p.businessName, 80)}`,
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
      max_tokens: 8000,
      thinking: { type: "adaptive" },
      output_config: { effort: "low", format: betaZodOutputFormat(ShipGuideSchema) },
      ...fallbackParams(model),
      system: systemPrompt(delivery),
      messages: [
        {
          role: "user",
          content: `Reference articles:\n\n${reference}\n\nThe sale:\n${facts}`,
        },
      ],
    });

    if (response.stop_reason === "refusal") return fail(422, "The AI declined this request");
    if (response.stop_reason === "max_tokens" || !response.parsed_output) {
      console.error("Ship guide output incomplete:", response.stop_reason);
      return fail(502, "The AI response was incomplete");
    }
    const guide = normalizeGuide(response.parsed_output);

    // A citation must point at an article we actually gave it.
    for (const step of guide.steps) {
      step.source_ids = step.source_ids.filter((id) => knownIds.has(id));
    }

    return Response.json(
      { guide, model: response.model, ms: Date.now() - started },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Ship guide generation failed:", error);
    return fail(upstreamStatus(error), "The AI could not build the shipping guide");
  }
}
