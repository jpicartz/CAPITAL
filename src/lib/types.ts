import type { PriceResearch } from "./pricing";
import type { Understanding } from "./productTypes";
import type { ListingDraft, ShipGuide } from "./schema";

export type Lang = "es" | "en";

export const PLATFORM_IDS = [
  "shopify",
  "facebook",
  "instagram",
  "etsy",
  "ebay",
  "mercadolibre",
  "whatnot",
  "ubereats",
  "doordash",
] as const;

export type PlatformId = (typeof PLATFORM_IDS)[number];

export function isPlatformId(value: unknown): value is PlatformId {
  return typeof value === "string" && (PLATFORM_IDS as readonly string[]).includes(value);
}

export interface Profile {
  name: string;
  email: string;
  businessName: string;
  businessType: string;
  location: string;
  language: Lang;
  /** Preferred currency (ISO 4217), e.g. USD for an owner who prices in dollars. Unset = by location. */
  currency?: string;
}

/**
 * "listed" covers both publish styles: a connected store got its draft, or the
 * owner finished the guided copy-and-paste. Nothing actually leaves the app.
 */
export type PlatformStatus = "guided" | "listed" | "sold" | "shipped";

export interface Sale {
  platform: PlatformId;
  orderNumber: string;
  buyerName: string;
  buyerCity: string;
  buyerCountry: string;
  soldAt: number;
}

export interface Listing {
  id: string;
  createdAt: number;
  photo: string; // small JPEG data URL, kept for display only
  transcript: string;
  draft: ListingDraft;
  /** The AI's draft before the owner answered questions; what "save as backup" keeps. */
  originalDraft: ListingDraft;
  draftSource: "ai" | "backup";
  /** One of the demo account's ready-made products (see demoCatalog.ts), not something this owner listed. */
  sample?: boolean;
  /** Product type id from the questions step (see productTypes.ts). */
  productType?: string;
  /** What the AI understood and asked before writing; what "save as backup" replays offline. */
  understanding?: Understanding;
  /** The last price research done for this product (asking prices found on the web, with links). */
  priceResearch?: PriceResearch;
  platforms: Partial<Record<PlatformId, PlatformStatus>>;
  /** Fields copied so far in guided setup, per platform. */
  guidedCopied: Partial<Record<PlatformId, string[]>>;
  sale?: Sale;
  shipGuide?: ShipGuide;
  shipGuideSource?: "ai" | "backup";
  /** Written right after posting, so the guide is instant when the sale fires. */
  shipGuidePrefetch?: { platform: PlatformId; guide: ShipGuide; source: "ai" | "backup" };
  /** Set when writing the guide failed at sale time; the ship screen offers a retry. */
  shipGuideError?: { status: number | null; message: string };
  shipStep?: number;
  /** Where the owner ships this order from and the packed weight; asked before the shipping steps. */
  shipFrom?: { place: string; kg: number };
}

/**
 * A device-only account. This is a pitch demo: there is no server and no
 * email. The password is kept as a SHA-256 hash, never as typed.
 */
export interface Account {
  name: string;
  email: string;
  passwordHash: string;
  createdAt: number;
}

/** How a store is set up: a (simulated) connection, or guided copy-and-paste. */
export type ChannelState = "connected" | "guided";

export interface DemoSettings {
  /** Skip the network entirely and use the saved results. */
  demoMode: boolean;
  /** Last real AI results, saved during rehearsal to use as the safety net. */
  backupListing?: ListingDraft;
  backupGuide?: ShipGuide;
  backupUnderstanding?: Understanding;
  backupPriceResearch?: PriceResearch;
}

export interface AppState {
  version: 1;
  account: Account | null;
  /** Logged in on this device. Logging out keeps the data. */
  session: boolean;
  channels: Partial<Record<PlatformId, ChannelState>>;
  profile: Profile | null;
  uiLang: Lang;
  listings: Listing[];
  demo: DemoSettings;
  /** Listing whose sale notification is currently showing. */
  notification: string | null;
}
