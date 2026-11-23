"use client";

import Link from "next/link";
import { useState } from "react";

import { useLang, useT } from "@/lib/i18n";
import { platformMeta } from "@/lib/platforms";
import { setState, useAppState } from "@/lib/store";
import type { ChannelState, PlatformId } from "@/lib/types";

import { Icon } from "./Icon";
import { PlatformMark, btn } from "./ui";

/** Mark a store as set up. Connected stores stand in for a partner-API connection (simulated). */
export function setChannel(id: PlatformId, value: ChannelState | null) {
  setState((s) => {
    const channels = { ...s.channels };
    if (value) channels[id] = value;
    else delete channels[id];
    return { ...s, channels };
  });
}

export function ChannelStatus({ id }: { id: PlatformId }) {
  const t = useT();
  const status = useAppState((s) => s.channels[id]);
  if (status === "connected")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-ok/12 px-2.5 py-1 text-[12px] font-bold text-ok">
        <Icon name="check" size={12} strokeWidth={3} />
        {t("connectedBadge")}
      </span>
    );
  if (status === "guided")
    return <span className="rounded-full bg-teal/12 px-2.5 py-1 text-[12px] font-bold text-teal">{t("guidedBadge")}</span>;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-sand/70 px-2.5 py-1 text-[12px] font-bold text-ink/70">
      <Icon name="plus" size={12} strokeWidth={3} />
      {t("notSetUp")}
    </span>
  );
}

/**
 * A store tile. Set-up stores open the sell flow for that store; the others
 * open the set-up sheet first.
 */
export function ChannelCard({ id, onSetup }: { id: PlatformId; onSetup: (id: PlatformId) => void }) {
  const lang = useLang();
  const meta = platformMeta(id);
  const status = useAppState((s) => s.channels[id]);
  const body = (
    <>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <PlatformMark id={id} size={40} />
        <ChannelStatus id={id} />
      </div>
      <p className="mt-3 text-[16px] font-bold leading-tight text-ink">{meta.name}</p>
      <p className="mt-1 text-[13px] leading-snug text-muted">{meta.blurb[lang]}</p>
    </>
  );
  const cls = "flex flex-col rounded-2xl border border-line bg-card p-4 text-left transition hover:border-deep/25 hover:shadow-sm active:scale-[0.99]";
  return status ? (
    <Link href={`/sell?platform=${id}`} className={cls}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={() => onSetup(id)} className={cls}>
      {body}
    </button>
  );
}

/** Bottom sheet (phone) / dialog (desktop) to set up one store. */
export function SetupSheet({ id, onClose }: { id: PlatformId; onClose: () => void }) {
  const t = useT();
  const meta = platformMeta(id);
  const [busy, setBusy] = useState(false);
  const connected = meta.mode === "connected";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 lg:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-label={meta.name}
        className="rise w-full max-w-[460px] rounded-t-3xl bg-card p-6 pb-[max(env(safe-area-inset-bottom),24px)] lg:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3">
          <PlatformMark id={id} size={48} />
          <h2 className="text-[22px] font-bold leading-tight text-deep">
            {t(connected ? "setupConnectedTitle" : "setupGuidedTitle", { platform: meta.name })}
          </h2>
        </div>
        <p className="mt-4 text-[16px] leading-relaxed text-ink">
          {t(connected ? "setupConnectedBody" : "setupGuidedBody", { platform: meta.name })}
        </p>
        <p className="mt-3 text-[13px] text-muted">{t("demoNote")}</p>
        <div className="mt-6 flex flex-col gap-2">
          <button
            type="button"
            className={btn.primary}
            disabled={busy}
            onClick={() => {
              if (!connected) {
                setChannel(id, "guided");
                onClose();
                return;
              }
              setBusy(true);
              setTimeout(() => {
                setChannel(id, "connected");
                onClose();
              }, 900);
            }}
          >
            {busy ? (
              <>
                <span className="size-5 animate-spin rounded-full border-2 border-cream border-t-transparent" />
                {t("connecting")}
              </>
            ) : (
              <>
                <Icon name={connected ? "link" : "check"} size={20} />
                {connected ? t("connectDemo") : t("turnOnGuided")}
              </>
            )}
          </button>
          <button type="button" className={`${btn.ghost} w-full`} onClick={onClose}>
            {t("cancel")}
          </button>
        </div>
      </div>
    </div>
  );
}
