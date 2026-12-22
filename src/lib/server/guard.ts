/*
  Request gating shared by the API routes:

  - the routes take DATA, never prompts, so they can't be used as a free
    general-purpose Claude endpoint by anyone reading the client bundle;
  - same-origin only, using Sec-Fetch-Site, which page JavaScript can't forge;
  - a best-effort per-instance rate limit. The Anthropic spend cap on this
    project's own key is the real backstop.
*/

const IS_PROD = process.env.NODE_ENV === "production";

function originAllowed(origin: string, host: string | null): boolean {
  try {
    const { hostname, protocol } = new URL(origin);
    if (!IS_PROD && (hostname === "localhost" || hostname === "127.0.0.1")) return true;
    // Phones on the same wifi hit the dev server by LAN IP over plain http.
    if (!IS_PROD && host && hostname === host.split(":")[0]) return true;
    if (protocol !== "https:") return false;
    // A preview deployment calls its own host, so same-host covers it. No
    // wildcard on *.vercel.app: anyone can claim a lookalike subdomain.
    return Boolean(host) && hostname === host!.split(":")[0];
  } catch {
    return false;
  }
}

export function requestAllowed(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return false;
  const origin = request.headers.get("origin");
  if (origin) return originAllowed(origin, request.headers.get("host"));
  return site === "same-origin";
}

const hits = new Map<string, { count: number; resetAt: number }>();

export function rateLimited(request: Request, limit: number, windowMs = 60_000): boolean {
  const pick = (value: string | null) => (value ?? "").split(",")[0].trim();
  const visitor =
    pick(request.headers.get("x-vercel-forwarded-for")) ||
    pick(request.headers.get("x-real-ip")) ||
    pick(request.headers.get("x-forwarded-for")) ||
    "unknown";
  // Counted per route: each has its own limit, so asking for help must not use up price research.
  const key = `${new URL(request.url).pathname}|${visitor}`;

  const now = Date.now();
  if (hits.size > 5000) {
    for (const [k, rec] of hits) if (now > rec.resetAt) hits.delete(k);
  }
  const rec = hits.get(key);
  if (!rec || now > rec.resetAt) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  rec.count += 1;
  return rec.count > limit;
}

export function fail(status: number, message: string) {
  return Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

/** A successful answer. Never cached: every one is specific to its request. */
export function ok(body: unknown) {
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}

/** Read and size-check a JSON body. content-length is absent under chunked encoding. */
async function readJson(request: Request, maxBytes: number): Promise<unknown | Response> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > maxBytes) return fail(413, "Request too large");
  try {
    const raw = await request.text();
    if (raw.length > maxBytes) return fail(413, "Request too large");
    return JSON.parse(raw);
  } catch {
    return fail(400, "Invalid JSON");
  }
}

/**
 * The checks every AI route makes before looking at its own fields: same
 * origin, rate limit, body size. Returns the body, or the refusal to send back.
 */
export async function readRequest(
  request: Request,
  { perMinute, maxBytes }: { perMinute: number; maxBytes: number },
): Promise<Record<string, unknown> | Response> {
  if (!requestAllowed(request)) return fail(403, "Forbidden origin");
  if (rateLimited(request, perMinute)) return fail(429, "Too many requests");
  const body = await readJson(request, maxBytes);
  return body instanceof Response ? body : ((body ?? {}) as Record<string, unknown>);
}

/** A base64 payload, not a URL: the API key must not be usable to fetch arbitrary addresses. */
export function isBase64(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9+/=]+$/.test(value.slice(0, 200));
}

export function cleanText(value: unknown, max: number): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";
}
