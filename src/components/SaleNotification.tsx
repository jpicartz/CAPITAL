"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { lowerFirst, useLang, useT } from "@/lib/i18n";
import { isDelivery, platformMeta } from "@/lib/platforms";
import { setState, useAppState } from "@/lib/store";

import { Icon } from "./Icon";
import { PlatformMark } from "./ui";

/** Two quick rising tones, like a register. WebAudio, so no sound file to load. */
function chime() {
  try {
    const ctx = new AudioContext();
    [880, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = "sine";
      const start = ctx.currentTime + i * 0.14;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.5);
    });
  } catch {
    // Sound is decoration; the banner is the message.
  }
}

/** The "you made a sale" push, drawn in-app so it shows on the mirrored phone. */
export function SaleNotification() {
  const router = useRouter();
  const t = useT();
  const lang = useLang();
  const listing = useAppState((s) => s.listings.find((l) => l.id === s.notification));
  const sale = listing?.sale;

  useEffect(() => {
    if (sale) {
      chime();
      navigator.vibrate?.([60, 40, 60]);
    }
  }, [sale]);

  if (!listing || !sale) return null;

  const dismiss = () => setState((s) => ({ ...s, notification: null }));

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-40 flex justify-center px-3 pt-[max(env(safe-area-inset-top),10px)]">
      <div className="drop-in pointer-events-auto flex w-full max-w-[420px] items-center gap-3 rounded-3xl bg-deep p-3.5 text-cream shadow-2xl">
        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
          onClick={() => {
            dismiss();
            router.push(`/item/${listing.id}/ship`);
          }}
        >
          <PlatformMark id={sale.platform} size={44} />
          <span className="min-w-0">
            <span className="block text-[16px] font-bold leading-snug">
              {t("soldTitle", { item: lowerFirst(listing.draft.item_name[lang]) })}
            </span>
            <span className="block text-[13px] leading-snug text-teal-soft">
              {t("soldSub", { platform: platformMeta(sale.platform).name, order: sale.orderNumber, city: sale.buyerCity })}
            </span>
            <span className="mt-1 inline-flex items-center gap-1 text-[13px] font-bold text-accent">
              {t(isDelivery(sale.platform) ? "prepCta" : "soldCta")} <Icon name="chevron" size={14} />
            </span>
          </span>
        </button>
        <button type="button" onClick={dismiss} aria-label={t("close")} className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10">
          <Icon name="close" size={16} />
        </button>
      </div>
    </div>
  );
}
