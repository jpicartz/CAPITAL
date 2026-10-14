"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { DEMO_PROFILE } from "./demo";
import { sampleListings } from "./demoCatalog";
import { getState, setState, useAppState, useHydrated } from "./store";

/*
  Simulated accounts. Everything lives on this device: there is no server,
  no email, and no recovery. That's deliberate for a pitch demo, and the
  Settings screen says so. Passwords are stored only as a SHA-256 hash.
*/

async function hash(password: string): Promise<string> {
  const bytes = new TextEncoder().encode(password);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

const normalizeEmail = (email: string) => email.trim().toLowerCase();

export async function signUp(name: string, email: string, password: string) {
  const passwordHash = await hash(password);
  setState((s) => ({
    ...s,
    account: { name: name.trim(), email: normalizeEmail(email), passwordHash, createdAt: Date.now() },
    session: true,
    // A new account starts from scratch: no profile, no stores set up.
    profile: null,
    channels: {},
    listings: [],
    notification: null,
  }));
}

/** Returns false when the email or password doesn't match this device's account. */
export async function logIn(email: string, password: string): Promise<boolean> {
  const account = getState().account;
  if (!account || account.email !== normalizeEmail(email)) return false;
  if (account.passwordHash !== (await hash(password))) return false;
  setState((s) => ({ ...s, session: true }));
  return true;
}

export function logOut() {
  setState((s) => ({ ...s, session: false, notification: null }));
}

/** The demo maker's ready-made account (see DEMO_PROFILE), for getting to the good part fast on stage. */
export async function enterDemoAccount() {
  const passwordHash = await hash("demo1234");
  setState((s) => ({
    ...s,
    account: { name: DEMO_PROFILE.name, email: DEMO_PROFILE.email, passwordHash, createdAt: Date.now() },
    session: true,
    profile: DEMO_PROFILE,
    uiLang: DEMO_PROFILE.language,
    channels: { shopify: "connected", etsy: "connected", facebook: "guided" },
    // The maker already sells a few things, so Products and Resultados have a
    // history to show. Older samples (from an earlier demo maker) are replaced.
    listings: [...s.listings.filter((l) => !l.sample), ...sampleListings(Date.now())],
  }));
}

/**
 * Keep signed-out visitors out of the app screens. Waits for stored state to
 * load first, so a refresh doesn't bounce a logged-in owner to the login page.
 */
export function useRequireSession() {
  const router = useRouter();
  const hydrated = useHydrated();
  const session = useAppState((s) => s.session);
  const hasAccount = useAppState((s) => Boolean(s.account));
  const hasProfile = useAppState((s) => Boolean(s.profile));

  useEffect(() => {
    if (!hydrated) return;
    if (!session) router.replace(hasAccount ? "/login" : "/");
    else if (!hasProfile) router.replace("/onboarding");
  }, [hydrated, session, hasAccount, hasProfile, router]);

  return hydrated && session && hasProfile;
}
