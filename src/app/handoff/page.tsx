"use client";

import { useSyncExternalStore } from "react";

import { CopyButton, PlatformMark, Screen, TopBar } from "@/components/ui";
import { decodeHandoff } from "@/lib/handoff";
import { useT } from "@/lib/i18n";
import { platformMeta } from "@/lib/platforms";

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

/** Opened from the QR code on a second device: the same fields, ready to copy. */
export default function Handoff() {
  const t = useT();
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => "",
  );
  const packet = hash ? decodeHandoff(hash) : null;

  return (
    <Screen>
      <TopBar />
      {packet && (
        <>
          <div className="rise mt-4 flex items-center gap-3">
            <PlatformMark id={packet.p} size={44} />
            <h1 className="font-display text-[24px] font-semibold text-deep">{platformMeta(packet.p).name}</h1>
          </div>
          <ol className="mt-5 flex flex-col gap-3">
            {packet.f.map(([label, value]) => (
              <li key={label} className="rounded-3xl border border-line bg-card p-4">
                <p className="text-[13px] font-bold uppercase tracking-wide text-muted">{label}</p>
                <p className="mt-1.5 whitespace-pre-line text-[15px] leading-snug text-ink">{value}</p>
                <div className="mt-3 flex justify-end">
                  <CopyButton value={value} />
                </div>
              </li>
            ))}
          </ol>
          {platformMeta(packet.p).createUrl && (
            <a
              href={platformMeta(packet.p).createUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 text-center text-[15px] font-semibold text-teal"
            >
              {t("openPlatform", { platform: platformMeta(packet.p).name })}
            </a>
          )}
        </>
      )}
    </Screen>
  );
}
