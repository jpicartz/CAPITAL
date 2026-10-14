"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";

import { openHelp } from "@/lib/help";
import { setUiLang, useLang, useT } from "@/lib/i18n";
import { platformMeta } from "@/lib/platforms";
import { speak, stopSpeaking } from "@/lib/speech";
import type { Lang, PlatformId } from "@/lib/types";

import { DemoPanel } from "./DemoPanel";
import { Brand, Icon } from "./Icon";

export const btn = {
  primary:
    "inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-deep px-5 py-4 text-[17px] font-semibold text-cream transition active:scale-[0.98] hover:bg-deep/90 disabled:bg-sand disabled:text-muted disabled:active:scale-100",
  accent:
    "inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-accent px-5 py-4 text-[17px] font-semibold text-deep transition active:scale-[0.98] hover:bg-accent/90 disabled:bg-sand disabled:text-muted disabled:active:scale-100",
  ghost:
    "inline-flex items-center justify-center gap-2 rounded-2xl border border-line bg-card px-4 py-3 text-[15px] font-semibold text-ink transition active:scale-[0.98] hover:border-deep/30 disabled:opacity-40",
  quiet: "inline-flex items-center gap-1.5 text-[15px] font-semibold text-teal active:opacity-60",
  /** Outline button for destructive actions (always confirmed first). */
  danger:
    "inline-flex items-center justify-center gap-2 rounded-2xl border border-line bg-card px-4 py-3 text-[15px] font-semibold text-[#b42318] transition active:scale-[0.98] hover:border-[#b42318]/40",
  /** Content-width versions, for buttons that sit inline with others. */
  primarySm:
    "inline-flex items-center justify-center gap-2 rounded-2xl bg-deep px-4 py-2.5 text-[15px] font-semibold text-cream transition hover:bg-deep/90 active:scale-[0.98]",
  accentSm:
    "inline-flex items-center justify-center gap-2 rounded-2xl bg-accent px-6 py-3.5 text-[16px] font-semibold text-deep transition hover:bg-accent/90 active:scale-[0.98]",
};

/**
 * A focused task screen (listing, posting, shipping). One phone-width column
 * on a phone; `wide` lets a laptop use the whole width, for screens laid out
 * in two columns (photo beside the work).
 */
export function Screen({ children, className = "", wide = false }: { children: ReactNode; className?: string; wide?: boolean }) {
  return (
    <main
      className={`mx-auto flex min-h-dvh w-full max-w-[440px] flex-col px-4 pb-[max(env(safe-area-inset-bottom),24px)] lg:pt-6 ${wide ? "lg:max-w-[1180px] lg:px-10" : "lg:max-w-[600px]"} ${className}`}
    >
      {children}
    </main>
  );
}

/** A main section (Home, Products, …): wide on desktop, room for the tab bar on phones. */
export function Page({
  title,
  sub,
  action,
  children,
}: {
  title: string;
  sub?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto w-full max-w-[1320px] px-4 pb-32 pt-5 lg:px-12 lg:pb-16 lg:pt-12">
      <div className="rise flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[30px] font-bold leading-[1.1] text-deep lg:text-[42px]">{title}</h1>
          {/* The deck's short gold rule under every title. */}
          <span className="mt-3 block h-[2px] w-10 bg-accent" aria-hidden="true" />
          {sub && <p className="mt-3 text-[16px] text-muted lg:text-[17px]">{sub}</p>}
        </div>
        {action}
      </div>
      <div className="mt-7 lg:mt-10">{children}</div>
    </main>
  );
}

/**
 * Wraps the logo: a long press opens the presenter's demo panel, so a sale can
 * be triggered on stage without a visible "fake" button.
 */
export function LogoPress({ children }: { children: ReactNode }) {
  const [panel, setPanel] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const end = () => {
    if (timer.current) clearTimeout(timer.current);
  };
  return (
    <>
      <div
        className="select-none [-webkit-touch-callout:none]"
        onPointerDown={() => {
          timer.current = setTimeout(() => {
            setPanel(true);
            navigator.vibrate?.(30);
          }, 650);
        }}
        onPointerUp={end}
        onPointerLeave={end}
        onContextMenu={(e) => e.preventDefault()}
      >
        {children}
      </div>
      {panel && <DemoPanel onClose={() => setPanel(false)} />}
    </>
  );
}

/**
 * Header for task screens and the signed-out pages. On desktop the sidebar
 * already shows the logo and language, so only the back button stays.
 */
export function TopBar({ back, help = true }: { back?: string | (() => void); help?: boolean }) {
  const router = useRouter();
  const t = useT();
  const lang = useLang();

  return (
    <header className="sticky top-0 z-20 -mx-4 flex items-center gap-2 bg-deep px-4 pb-2.5 pt-[max(env(safe-area-inset-top),12px)] text-white lg:static lg:mx-0 lg:bg-transparent lg:px-0 lg:text-deep">
      {back && (
        <button
          type="button"
          aria-label={t("back")}
          onClick={() => (typeof back === "string" ? router.push(back) : back())}
          className="-ml-2 grid size-10 place-items-center rounded-full hover:bg-white/10 active:bg-white/15 lg:hover:bg-sand/60"
        >
          <Icon name="back" size={24} />
        </button>
      )}
      <div className="lg:hidden">
        <LogoPress>
          <Brand size={28} inverse />
        </LogoPress>
      </div>
      <div className="ml-auto flex items-center gap-2 lg:hidden">
        <LangToggle lang={lang} inverse />
        {help && (
          <button
            type="button"
            aria-label={t("helpMe")}
            onClick={() => openHelp()}
            className="grid size-9 place-items-center rounded-full bg-accent text-deep active:scale-95"
          >
            <Icon name="help" size={20} />
          </button>
        )}
      </div>
    </header>
  );
}

/** ES / EN switch. `inverse` is the version for the navy bars. */
export function LangToggle({ lang, inverse = false }: { lang: Lang; inverse?: boolean }) {
  return (
    <div className={`flex rounded-full border p-0.5 text-[13px] font-bold ${inverse ? "border-white/25" : "border-line bg-card"}`}>
      {(["es", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setUiLang(l)}
          aria-pressed={lang === l}
          className={`rounded-full px-3 py-1.5 uppercase transition ${
            lang === l ? (inverse ? "bg-accent text-deep" : "bg-deep text-white") : inverse ? "text-white/75" : "text-muted"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

export function PlatformMark({ id, size = 40 }: { id: PlatformId; size?: number }) {
  const meta = platformMeta(id);
  return (
    <span
      className="grid shrink-0 place-items-center font-bold"
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        background: meta.color,
        color: meta.ink,
        fontSize: size * (meta.short.length > 1 ? 0.36 : 0.44),
      }}
      aria-hidden="true"
    >
      {meta.short}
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
export function ListenButton({
  text,
  lang,
  label,
  compact = false,
}: {
  text: string;
  lang: Lang;
  label?: string;
  compact?: boolean;
}) {
  const t = useT();
  const [speaking, setSpeaking] = useState(false);
  return (
    <button
      type="button"
      className={compact ? "inline-flex items-center gap-1 text-[13px] font-semibold text-teal" : btn.ghost}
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
      <Icon name={speaking ? "stop" : "speaker"} size={compact ? 16 : 20} />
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
        <span key={i} className={`h-1 flex-1 ${i <= current ? "bg-accent" : "bg-sand"}`} />
      ))}
    </div>
  );
}

export function Card({ children, className = "", flush = false }: { children: ReactNode; className?: string; flush?: boolean }) {
  return <div className={`rounded-2xl border border-line bg-card ${flush ? "overflow-hidden" : "p-4"} ${className}`}>{children}</div>;
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={btn.quiet}>
      {children}
    </Link>
  );
}

/** "Don't get it? Ask" — opens Help me with a question already filled in. */
export function AskLink({ question }: { question: string }) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={() => openHelp(question)}
      className="inline-flex items-center gap-1 text-[13px] font-semibold text-teal hover:underline"
    >
      <Icon name="help" size={15} />
      {t("helpWhatsThis")}
    </button>
  );
}
