"use client";

import { useEffect, useSyncExternalStore } from "react";

import type { PlatformId } from "./types";

/*
  The "Help me" panel's state: whether it's open, an optional question to
  pre-fill, and what the owner is looking at. Pages declare their context so
  the AI can answer about *this* screen ("what's a tracking number?" while
  shipping on Shopify). Kept in memory only: nothing here needs to survive a
  reload.
*/

export type HelpScreen =
  | "home"
  | "products"
  | "item"
  | "sell"
  | "price"
  | "post"
  | "ship"
  | "channels"
  | "orders"
  | "analytics"
  | "help"
  | "business"
  | "settings";

export interface HelpContext {
  screen: HelpScreen;
  platform?: PlatformId;
  item?: string;
  step?: string;
}

interface HelpState {
  open: boolean;
  prefill: string;
  context: HelpContext;
}

let state: HelpState = { open: false, prefill: "", context: { screen: "home" } };
const listeners = new Set<() => void>();

function set(next: Partial<HelpState>) {
  state = { ...state, ...next };
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useHelp(): HelpState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
}

export function openHelp(prefill = "", context?: HelpContext) {
  set({ open: true, prefill, ...(context ? { context } : {}) });
}

export function closeHelp() {
  set({ open: false, prefill: "" });
}

/**
 * Declare what this screen is about. Compared field by field so a page that
 * re-renders with the same context doesn't notify every listener.
 */
export function useHelpContext(context: HelpContext) {
  const { screen, platform, item, step } = context;
  useEffect(() => {
    const c = state.context;
    if (c.screen === screen && c.platform === platform && c.item === item && c.step === step) return;
    set({ context: { screen, platform, item, step } });
  }, [screen, platform, item, step]);
}
