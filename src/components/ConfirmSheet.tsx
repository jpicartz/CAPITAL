"use client";

import type { ReactNode } from "react";

import { useT } from "@/lib/i18n";

import { btn } from "./ui";

/** Ask before anything destructive. Bottom sheet on phones, dialog on desktop. */
export function ConfirmSheet({
  title,
  body,
  note,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  title: string;
  body: string;
  note?: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const t = useT();
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 lg:items-center" onClick={onClose}>
      <div
        role="alertdialog"
        aria-label={title}
        className="rise w-full max-w-[440px] rounded-t-3xl bg-card p-6 pb-[max(env(safe-area-inset-bottom),24px)] lg:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-[22px] font-bold leading-tight text-deep">{title}</h2>
        <p className="mt-3 text-[16px] leading-relaxed text-ink">{body}</p>
        {note && <p className="mt-3 rounded-xl bg-peach/70 px-3 py-2 text-[14px] leading-relaxed text-accent-ink">{note}</p>}
        <div className="mt-6 flex flex-col gap-2">
          <button
            type="button"
            className="inline-flex w-full items-center justify-center rounded-2xl bg-[#b42318] px-5 py-4 text-[17px] font-semibold text-white transition hover:bg-[#b42318]/90 active:scale-[0.98]"
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
          <button type="button" className={`${btn.ghost} w-full`} onClick={onClose}>
            {t("cancel")}
          </button>
        </div>
      </div>
    </div>
  );
}
