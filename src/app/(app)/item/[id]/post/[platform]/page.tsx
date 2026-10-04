"use client";

import { useParams, useRouter } from "next/navigation";
import QRCode from "qrcode";
import { useEffect, useState } from "react";

import { Icon, type IconName } from "@/components/Icon";
import { CopyButton, PlatformMark, Screen, StepDots, TopBar, btn } from "@/components/ui";
import { encodeHandoff } from "@/lib/handoff";
import { useHelpContext } from "@/lib/help";
import { translate, useLang, useT } from "@/lib/i18n";
import { buildVariant, platformMeta } from "@/lib/platforms";
import { markGuidedDone } from "@/lib/publish";
import { speak } from "@/lib/speech";
import { updateListing, useAppState } from "@/lib/store";
import { isPlatformId } from "@/lib/types";

type Phase = "device" | "phone" | "qr";

/**
 * Guided setup for stores with no listing API (deck slide 7). The owner does
 * the posting; we hand them each field in the right order.
 */
export default function GuidedPost() {
  const params = useParams<{ id: string; platform: string }>();
  const router = useRouter();
  const t = useT();
  const lang = useLang();
  const listing = useAppState((s) => s.listings.find((l) => l.id === params.id));
  const profile = useAppState((s) => s.profile);
  const [phase, setPhase] = useState<Phase>("device");
  const [qr, setQr] = useState<string | null>(null);

  const platform = isPlatformId(params.platform) ? params.platform : null;
  useHelpContext({ screen: "post", platform: platform ?? undefined, item: listing?.draft.item_name[lang] });
  const fields = listing && platform ? buildVariant(platform, listing.draft, profile, lang) : [];

  useEffect(() => {
    if (phase !== "qr" || !platform || fields.length === 0) return;
    const url = `${window.location.origin}/handoff#${encodeHandoff(platform, fields)}`;
    QRCode.toDataURL(url, { margin: 1, width: 640, errorCorrectionLevel: "L", color: { dark: "#0b3c49", light: "#ffffff" } })
      .then(setQr)
      .catch((error) => console.warn("QR failed", error));
    // fields is rebuilt every render; its inputs are the listing and language.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, platform, listing?.draft, lang]);

  if (!listing || !platform) {
    return (
      <Screen>
        <TopBar back="/home" />
      </Screen>
    );
  }

  const meta = platformMeta(platform);
  const copied = listing.guidedCopied[platform] ?? [];
  const done = () => {
    markGuidedDone(listing.id, platform);
    router.replace(`/item/${listing.id}`);
  };

  if (phase === "device") {
    const options: { icon: IconName; title: string; sub: string; go: () => void }[] = [
      { icon: "phone", title: t("thisPhone"), sub: t("thisPhoneSub", { platform: meta.name }), go: () => setPhase("phone") },
      { icon: "monitor", title: t("otherDevice"), sub: t("otherDeviceSub"), go: () => setPhase("qr") },
      { icon: "clock", title: t("later"), sub: t("laterSub"), go: () => router.replace(`/item/${listing.id}`) },
    ];
    return (
      <Screen>
        <TopBar back={`/item/${listing.id}`} />
        <section className="rise mt-4">
          <PlatformMark id={platform} size={56} />
          <h1 className="mt-4 text-[30px] font-bold tracking-tight leading-tight text-deep">{t("deviceQ")}</h1>
          <p className="mt-2 text-[16px] leading-relaxed text-muted">{t("deviceSub", { platform: meta.name })}</p>
        </section>
        <div className="mt-6 flex flex-col gap-3">
          {options.map((o) => (
            <button
              key={o.title}
              type="button"
              onClick={o.go}
              className="flex items-center gap-4 rounded-3xl border border-line bg-card p-4 text-left transition active:scale-[0.99]"
            >
              <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-teal/12 text-teal">
                <Icon name={o.icon} size={28} />
              </span>
              <span>
                <span className="block text-[18px] font-bold text-ink">{o.title}</span>
                <span className="block text-[14px] leading-snug text-muted">{o.sub}</span>
              </span>
            </button>
          ))}
        </div>
      </Screen>
    );
  }

  if (phase === "qr") {
    return (
      <Screen>
        <TopBar back={() => setPhase("device")} />
        <section className="rise mt-4 flex flex-1 flex-col items-center text-center">
          <h1 className="text-[28px] font-bold tracking-tight leading-tight text-deep">{t("scanTitle")}</h1>
          <p className="mt-2 text-[15px] text-muted">{t("scanSub")}</p>
          <div className="mt-6 rounded-3xl border border-line bg-white p-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL */}
            {qr ? <img src={qr} alt="" className="size-64" /> : <div className="size-64" />}
          </div>
        </section>
        <div className="pt-6">
          <button type="button" className={btn.primary} onClick={done}>
            <Icon name="check" size={22} />
            {t("markPosted")}
          </button>
        </div>
      </Screen>
    );
  }

  return (
    <Screen>
      <TopBar back={() => setPhase("device")} />
      <section className="rise mt-3">
        <div className="flex items-center gap-3">
          <PlatformMark id={platform} size={44} />
          <div>
            <h1 className="text-[22px] font-bold tracking-tight leading-tight text-deep">{meta.name}</h1>
            <p className="text-[14px] font-semibold text-muted">
              {t("copyProgress", { n: copied.length, total: fields.length })}
            </p>
          </div>
        </div>
        <div className="mt-3">
          <StepDots total={fields.length} current={copied.length - 1} />
        </div>
      </section>

      <ol className="mt-5 flex flex-col gap-3">
        {fields.map((f, i) => {
          const isCopied = copied.includes(f.key);
          const instruction = translate(lang, "pasteInto", { label: f.label });
          return (
            <li key={f.key} className={`rounded-3xl border bg-card p-4 ${isCopied ? "border-ok/40" : "border-line"}`}>
              <div className="flex items-center gap-2">
                <span
                  className={`grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-bold ${isCopied ? "bg-ok text-white" : "bg-sand text-ink"}`}
                >
                  {isCopied ? <Icon name="check" size={14} strokeWidth={3} /> : i + 1}
                </span>
                <span className="text-[13px] font-bold uppercase tracking-wide text-muted">{f.label}</span>
                <button
                  type="button"
                  aria-label={t("listen")}
                  onClick={() => speak(instruction, lang)}
                  className="ml-auto grid size-8 place-items-center rounded-full text-teal active:bg-cream"
                >
                  <Icon name="speaker" size={18} />
                </button>
              </div>
              <p className={`mt-2 text-[15px] leading-snug text-ink ${f.multiline ? "line-clamp-3 whitespace-pre-line" : ""}`}>{f.value}</p>
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-[13px] leading-snug text-muted">{instruction}</span>
                <CopyButton
                  value={f.value}
                  onCopied={() =>
                    updateListing(listing.id, (l) => {
                      const prev = l.guidedCopied[platform] ?? [];
                      return prev.includes(f.key)
                        ? l
                        : { ...l, guidedCopied: { ...l.guidedCopied, [platform]: [...prev, f.key] } };
                    })
                  }
                />
              </div>
            </li>
          );
        })}
      </ol>

      <div className="mt-6 flex flex-col gap-3">
        {meta.createUrl && (
          <a href={meta.createUrl} target="_blank" rel="noopener noreferrer" className={btn.ghost}>
            <Icon name="external" size={18} />
            {t("openPlatform", { platform: meta.name })}
          </a>
        )}
        <button type="button" className={btn.primary} onClick={done}>
          <Icon name="check" size={22} />
          {t("markPosted")}
        </button>
      </div>
    </Screen>
  );
}
