import Anthropic from "@anthropic-ai/sdk";

/*
  One place for model choice. Sonnet 5 by default, chosen for the stage: on
  the real listing prompt it took ~9 s against Opus 5's 11.6-15.4 s, and it
  passed the same never-guess-the-price check. TRADEBRIDGE_MODEL=claude-opus-5
  switches back. Both take adaptive thinking and `effort`, so the request
  shape doesn't change between them.
*/

const ALLOWED_MODELS = ["claude-opus-5", "claude-sonnet-5"] as const;
type Model = (typeof ALLOWED_MODELS)[number];

export function modelId(): Model {
  const requested = process.env.TRADEBRIDGE_MODEL;
  return (ALLOWED_MODELS as readonly string[]).includes(requested ?? "")
    ? (requested as Model)
    : "claude-sonnet-5";
}

/**
 * Server-side refusal fallback: if a safety classifier declines, the API
 * re-runs the request on Anthropic's recommended model inside the same call.
 * Only sent for Opus 5, the model it's documented for here.
 */
export function fallbackParams(model: Model) {
  return model === "claude-opus-5"
    ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
    : {};
}

let client: Anthropic | null = null;

export function claude(): Anthropic | null {
  if (!process.env.ANTHROPIC_API_KEY) return null;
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
