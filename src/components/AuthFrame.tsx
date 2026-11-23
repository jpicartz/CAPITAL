"use client";

import type { InputHTMLAttributes, ReactNode } from "react";

import { useLang, useT } from "@/lib/i18n";

import { Brand, Icon } from "./Icon";
import { LangToggle, LogoPress } from "./ui";

/**
 * Frame for the signed-out screens. Desktop: a deep-teal brand panel beside
 * the form. Phone: just the form, under the logo.
 */
export function AuthFrame({ children }: { children: ReactNode }) {
  const t = useT();
  const lang = useLang();
  const points = [t("authPoint1"), t("authPoint2"), t("authPoint3")];

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="hidden flex-col justify-between bg-deep p-12 text-white lg:flex">
        <LogoPress>
          <span className="flex items-center gap-3">
            <Brand size={40} inverse />
          </span>
        </LogoPress>
        <div>
          <p className="text-gradient-on-dark max-w-[500px] text-[46px] font-extrabold leading-[1.06] tracking-[-0.035em]">{t("tagline")}</p>
          <span className="mt-6 block h-[2px] w-12 bg-accent" aria-hidden="true" />
          <ul className="mt-8 flex flex-col gap-4">
            {points.map((p) => (
              <li key={p} className="flex max-w-[440px] items-start gap-3 text-[17px] leading-snug text-white/85">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-accent text-deep">
                  <Icon name="check" size={14} strokeWidth={3} />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-[15px] text-white/60">AIS Tech Challenge × UN SDG #8</p>
      </aside>

      <main className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col px-5 pb-8 pt-[max(env(safe-area-inset-top),16px)] lg:max-w-[460px] lg:justify-center lg:pt-8">
        <div className="flex items-center justify-between lg:justify-end">
          <span className="lg:hidden">
            <LogoPress>
              <Brand size={32} />
            </LogoPress>
          </span>
          <LangToggle lang={lang} />
        </div>
        <div className="rise mt-10 lg:mt-0">{children}</div>
      </main>
    </div>
  );
}

/** Labeled input used by the sign-up, log-in and profile forms. */
export function Field({
  label,
  hint,
  error,
  ...props
}: { label: string; hint?: string; error?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between gap-2">
        <span className="text-[15px] font-semibold text-ink">{label}</span>
        {hint && <span className="text-[13px] text-muted">{hint}</span>}
      </span>
      <input
        {...props}
        className={`w-full rounded-2xl border bg-card px-4 py-3.5 text-[17px] outline-none transition focus:border-teal ${error ? "border-accent" : "border-line"}`}
      />
      {error && <span className="mt-1 block text-[13px] font-medium text-accent-ink">{error}</span>}
    </label>
  );
}
