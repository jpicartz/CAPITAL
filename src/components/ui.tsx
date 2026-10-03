"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";

import { setUiLang, useLang, useT } from "@/lib/i18n";
import { platformMeta } from "@/lib/platforms";
import { speak, stopSpeaking } from "@/lib/speech";
import type { Lang, PlatformId } from "@/lib/types";

import { DemoPanel } from "./DemoPanel";
import { Icon, Logo } from "./Icon";

export const btn = {
  primary:
    "inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-deep px-5 py-4 text-[17px] font-semibold text-cream shadow-[0_2px_0_rgb(0_0_0/0.15)] transition active:scale-[0.98] disabled:bg-sand disabled:text-muted disabled:shadow-none disabled:active:scale-100",
  accent:
    "inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-accent px-5 py-4 text-[17px] font-semibold text-white shadow-[0_2px_0_rgb(0_0_0/0.15)] transition active:scale-[0.98] disabled:bg-sand disabled:text-muted disabled:shadow-none disabled:active:scale-100",
  ghost:
    "inline-flex items-center justify-center gap-2 rounded-2xl border border-line bg-card px-4 py-3 text-[15px] font-semibold text-ink transition active:scale-[0.98] disabled:opacity-40",
  quiet: "inline-flex items-center gap-1.5 text-[15px] font-semibold text-teal active:opacity-60",
};

export function Screen({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <main
      className={`mx-auto flex min-h-dvh w-full max-w-[440px] flex-col px-4 pb-[max(env(safe-area-inset-bottom),24px)] ${className}`}
    >
      {children}
    </main>
  );
}

/**
 * Header on every screen. Long-pressing the logo opens the demo panel, so the
 * presenter can trigger a sale without a visible "fake" button on stage.
 */
export function TopBar({ back }: { back?: string | (() => void) }) {
  const router = useRouter();
  const t = useT();
  const lang = useLang();
  const [panel, setPanel] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startPress = () => {
    timer.current = setTimeout(() => {
      setPanel(true);
      navigator.vibrate?.(30);
    }, 650);
  };
  const endPress = () => {
    if (timer.current) clearTimeout(timer.current);
  };

  return (
    <>
      <header className="sticky top-0 z-20 -mx-4 flex items-center gap-2 bg-cream/90 px-4 pb-2 pt-[max(env(safe-area-inset-top),12px)] backdrop-blur">
        {back && (
          <button
            type="button"
            aria-label={t("back")}
            onClick={() => (typeof back === "string" ? router.push(back) : back())}
            className="-ml-2 grid size-10 place-items-center rounded-full text-deep active:bg-sand"
          >
            <Icon name="back" size={24} />
          </button>
        )}
        <div
          className="flex select-none items-center gap-2 [-webkit-touch-callout:none]"
          onPointerDown={startPress}
          onPointerUp={endPress}
          onPointerLeave={endPress}
          onContextMenu={(e) => e.preventDefault()}
        >
          <Logo />
          <span className="font-display text-[19px] font-semibold tracking-tight text-deep">TradeBridge</span>
        </div>
        <LangToggle lang={lang} />
      </header>
      {panel && <DemoPanel onClose={() => setPanel(false)} />}
    </>
  );
}

function LangToggle({ lang }: { lang: Lang }) {
  return (
    <div className="ml-auto flex rounded-full border border-line bg-card p-0.5 text-[13px] font-bold">
      {(["es", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setUiLang(l)}
          aria-pressed={lang === l}
          className={`rounded-full px-3 py-1.5 uppercase transition ${lang === l ? "bg-deep text-cream" : "text-muted"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

export function PlatformMark({ id, size = 40 }: { id: PlatformId; size?: number }) {
  const meta = platformMeta(id);
  const initials = id === "mercadolibre" ? "ML" : id === "facebook" ? "f" : meta.name[0];
  return (
    <span
      className="grid shrink-0 place-items-center rounded-xl font-display font-bold"
      style={{ width: size, height: size, background: meta.color, color: meta.ink, fontSize: size * 0.42 }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

export function MicButton({
  listening,
  onClick,
  label,
  size = 96,
}: {
  listening: boolean;
  onClick: () => void;
  label: string;
  size?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={listening}
      aria-label={label}
      className={`grid shrink-0 place-items-center rounded-full text-white transition active:scale-95 ${listening ? "listening bg-accent" : "bg-deep"}`}
      style={{ width: size, height: size }}
    >
      <Icon name={listening ? "stop" : "mic"} size={size * 0.4} />
    </button>
  );
}

/** Reads text aloud; tapping again stops. */
export function ListenButton({ text, lang, label }: { text: string; lang: Lang; label?: string }) {
  const t = useT();
  const [speaking, setSpeaking] = useState(false);
  return (
    <button
      type="button"
      className={btn.ghost}
      onClick={() => {
        if (speaking) {
          stopSpeaking();
          setSpeaking(false);
        } else {
          setSpeaking(true);
          speak(text, lang, () => setSpeaking(false));
        }
      }}
    >
      <Icon name={speaking ? "stop" : "speaker"} size={20} />
      {speaking ? t("stop") : (label ?? t("listen"))}
    </button>
  );
}

export function CopyButton({ value, onCopied }: { value: string; onCopied?: () => void }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={`${btn.ghost} shrink-0 ${copied ? "border-ok text-ok" : ""}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
        } catch {
          // Clipboard needs HTTPS; on plain http the tap still counts for the demo.
        }
        setCopied(true);
        onCopied?.();
        setTimeout(() => setCopied(false), 1800);
      }}
    >
      <Icon name={copied ? "check" : "copy"} size={18} />
      {copied ? t("copied") : t("copy")}
    </button>
  );
}

export function StepDots({ total, current }: { total: number; current: number }) {
  return (
    <div className="flex gap-1.5" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= current ? "bg-teal" : "bg-sand"}`} />
      ))}
    </div>
  );
}

export function Card({ children, className = "", flush = false }: { children: ReactNode; className?: string; flush?: boolean }) {
  return <div className={`rounded-3xl border border-line bg-card ${flush ? "overflow-hidden" : "p-4"} ${className}`}>{children}</div>;
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={btn.quiet}>
      {children}
    </Link>
  );
}
