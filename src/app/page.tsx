"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { Logo } from "@/components/Icon";
import { getState, useHydrated } from "@/lib/store";

/** Sends each visitor to the right first screen once stored state has loaded. */
export default function Entry() {
  const router = useRouter();
  const hydrated = useHydrated();

  useEffect(() => {
    if (!hydrated) return;
    const { account, session, profile } = getState();
    if (!account) router.replace("/signup");
    else if (!session) router.replace("/login");
    else if (!profile) router.replace("/onboarding");
    else router.replace("/home");
  }, [hydrated, router]);

  return (
    <main className="grid min-h-dvh place-items-center">
      <Logo size={56} />
    </main>
  );
}
