"use client";

import { useSyncExternalStore } from "react";

import type { AppState, Listing } from "./types";

/*
  The whole app's state, persisted to localStorage. There is no backend, and
  accounts exist only on this device: this is a pitch demo, and the demo panel
  can wipe it between rehearsals.

  useSyncExternalStore gives server render and hydration the empty initial
  state, then switches to the stored state on the client without a
  set-state-in-effect round trip.
*/

// The app's earlier name. Renaming the key would drop everyone's saved state.
const KEY = "tradebridge:v1";

const INITIAL: AppState = {
  version: 1,
  account: null,
  session: false,
  channels: {},
  profile: null,
  uiLang: "es",
  listings: [],
  demo: { demoMode: false },
  notification: null,
};

let state: AppState = INITIAL;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) state = { ...INITIAL, ...(JSON.parse(raw) as Partial<AppState>) };
  } catch {
    // Private mode or corrupt data: start fresh rather than crash on stage.
  }
}

export function getState(): AppState {
  load();
  return state;
}

export function setState(update: (current: AppState) => AppState) {
  load();
  state = update(state);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch (error) {
    console.warn("Could not persist state", error);
  }
  for (const listener of listeners) listener();
}

export function updateListing(id: string, update: (listing: Listing) => Listing) {
  setState((s) => ({
    ...s,
    listings: s.listings.map((l) => (l.id === id ? update(l) : l)),
  }));
}

export function resetAll() {
  setState((s) => ({ ...INITIAL, demo: { ...INITIAL.demo, backupListing: s.demo.backupListing, backupGuide: s.demo.backupGuide, backupUnderstanding: s.demo.backupUnderstanding, backupPriceResearch: s.demo.backupPriceResearch } }));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Select a slice. The selector must return an existing reference, not a new object. */
export function useAppState<T>(selector: (s: AppState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(getState()),
    () => selector(INITIAL),
  );
}

const noop = () => () => {};

/** False during server render and hydration, true once stored state is readable. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

export function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}
