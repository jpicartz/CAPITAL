"use client";

import Link from "next/link";
import { useState } from "react";

import { ChannelStatus, SetupSheet, setChannel } from "@/components/Channels";
import { Page, PlatformMark, btn } from "@/components/ui";
import { useHelpContext } from "@/lib/help";
import { useLang, useT } from "@/lib/i18n";
import { PLATFORMS } from "@/lib/platforms";
import { useAppState } from "@/lib/store";
import type { PlatformId } from "@/lib/types";

/** "Sell online": which stores are set up, and setting up the rest. */
export default function Channels() {
  const t = useT();
  const lang = useLang();
  const channels = useAppState((s) => s.channels);
  const [setup, setSetup] = useState<PlatformId | null>(null);
  useHelpContext({ screen: "channels" });

  return (
    <Page title={t("sellOnlineTitle")} sub={t("sellOnlineSub")}>
      <div className="rise grid gap-3 md:grid-cols-2 lg:gap-4">
        {PLATFORMS.map((p) => {
          const status = channels[p.id];
          return (
            <div key={p.id} className="flex flex-col rounded-2xl border border-line bg-card p-5">
              <div className="flex items-start gap-4">
                <PlatformMark id={p.id} size={48} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[18px] font-bold text-ink">{p.name}</p>
                    <ChannelStatus id={p.id} />
                  </div>
                  <p className="mt-1 text-[15px] text-muted">{p.blurb[lang]}</p>
                  <p className="mt-2 text-[13px] text-muted">{p.mode === "connected" ? t("connectedBadge") : t("guidedBadge")} · {t("demoNote")}</p>
                </div>
              </div>
              <div className="mt-4 flex gap-2">
                {status ? (
                  <>
                    <Link href={`/sell?platform=${p.id}`} className={`${btn.primary} flex-1 py-3 text-[15px]`}>
                      {t("sellOn", { platform: p.name })}
                    </Link>
                    <button type="button" className={`${btn.ghost} text-muted`} onClick={() => setChannel(p.id, null)}>
                      {t("disconnect")}
                    </button>
                  </>
                ) : (
                  <button type="button" className={`${btn.ghost} flex-1`} onClick={() => setSetup(p.id)}>
                    {t("notSetUp")}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {setup && <SetupSheet id={setup} onClose={() => setSetup(null)} />}
    </Page>
  );
}
