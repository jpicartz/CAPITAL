import type { VariantField } from "./platforms";
import type { PlatformId } from "./types";

/*
  The setup packet for finishing on another device. It travels entirely in the
  URL fragment, which browsers never send to a server, and holds only the
  listing text: no account, no password, no personal data beyond what the
  owner is about to post publicly anyway.
*/

export interface HandoffPacket {
  p: PlatformId;
  f: [string, string][];
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(encoded: string): string {
  const b64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
}

export function encodeHandoff(platform: PlatformId, fields: VariantField[]): string {
  const packet: HandoffPacket = { p: platform, f: fields.map((f) => [f.label, f.value]) };
  return toBase64Url(JSON.stringify(packet));
}

export function decodeHandoff(hash: string): HandoffPacket | null {
  try {
    const packet = JSON.parse(fromBase64Url(hash.replace(/^#/, ""))) as HandoffPacket;
    return Array.isArray(packet.f) ? packet : null;
  } catch {
    return null;
  }
}
