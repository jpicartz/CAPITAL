import Anthropic from "@anthropic-ai/sdk";

/*
  One place for model choice. Sonnet 5.5 by default, chosen for the stage.
  Measured 2026-10-11 on the listing prompt (photo + answers -> bilingual
  listing): Sonnet 5.5 took 7.9-10.3 s, Opus 5.5 10.8-10.9 s, and the older
  Sonnet 5 10.1-14.3 s. All three kept to the never-invent rules; Opus's copy
  reads a little better. TRADEBRIDGE_MODEL=claude-opus-5-5 switches to it.
  Every model here takes adaptive thinking and `effort`, so the request shape
  doesn't change between them.
*/

const ALLOWED_MODELS = ["claude-sonnet-5-5", "claude-opus-5-5", "claude-sonnet-5", "claude-opus-5"] as const;
type Model = (typeof ALLOWED_MODELS)[number];

export function modelId(): Model {
  const requested = process.env.TRADEBRIDGE_MODEL;
  return (ALLOWED_MODELS as readonly string[]).includes(requested ?? "")
    ? (requested as Model)
    : "claude-sonnet-5-5";
}

/*
  The first look at an item (type + questions) runs on Haiku: measured
  2026-10-11 at ~3.4 s against Sonnet 5's ~6.5 s on the same prompt, and it
  picked the same types and asked the same things. The wait sits in front of
  the owner before any question shows, so speed wins here.
*/
const FAST_MODELS = ["claude-haiku-5-5", "claude-sonnet-5"] as const;

export function fastModelId(): (typeof FAST_MODELS)[number] {
  const requested = process.env.TRADEBRIDGE_FAST_MODEL;
  return (FAST_MODELS as readonly string[]).includes(requested ?? "")
    ? (requested as (typeof FAST_MODELS)[number])
    : "claude-haiku-5-5";
}

/**
 * Server-side refusal fallback: if a safety classifier declines, the API
 * re-runs the request on Anthropic's recommended model inside the same call.
 * Sent for the models that document it in its "default" form.
 */
const WITH_FALLBACK: readonly string[] = ["claude-sonnet-5-5", "claude-opus-5-5", "claude-opus-5"];

export function fallbackParams(model: string) {
  return WITH_FALLBACK.includes(model)
    ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
    : {};
}

let client: Anthropic | null = null;

/** The shared client, or null (and a line in the server log) when no key is set. */
export function claude(): Anthropic | null {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("ANTHROPIC_API_KEY is not configured");
    return null;
  }
  client ??= new Anthropic();
  return client;
}

/** Map SDK errors to a status the client can act on, without leaking upstream detail. */
export function upstreamStatus(error: unknown): number {
  if (error instanceof Anthropic.RateLimitError) return 503;
  if (error instanceof Anthropic.APIError && (error.status === 529 || (error.status ?? 0) >= 500)) return 503;
  if (error instanceof Anthropic.APIConnectionError) return 503;
  return 502;
}
