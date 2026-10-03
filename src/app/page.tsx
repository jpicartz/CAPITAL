"use client";

import Link from "next/link";

import { Logo } from "@/components/Icon";
import { Screen, TopBar, btn } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { useAppState } from "@/lib/store";

export default function Welcome() {
  const t = useT();
  const profile = useAppState((s) => s.profile);

  return (
    <Screen>
      <TopBar />
      <section className="rise flex flex-1 flex-col justify-center gap-6 py-10">
        <Logo size={72} />
        <h1 className="font-display text-[40px] font-semibold leading-[1.08] tracking-tight text-deep">
          {t("tagline")}
        </h1>
        <p className="text-[18px] leading-relaxed text-muted">{t("welcomeSub")}</p>
      </section>
      <div className="flex flex-col gap-3 pb-4">
        {profile ? (
          <Link href="/home" className={btn.accent}>
            {t("continueAs", { name: profile.name })}
          </Link>
        ) : (
          <Link href="/onboarding" className={btn.accent}>
            {t("getStarted")}
          </Link>
        )}
      </div>
    </Screen>
  );
}
