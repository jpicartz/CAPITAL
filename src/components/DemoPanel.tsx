"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { saveBackupFromLatest, simulateSale } from "@/lib/actions";
import { enterDemoAccount } from "@/lib/account";
import { DEMO_SCRIPT } from "@/lib/demo";
import { useT } from "@/lib/i18n";
import { resetAll, setState, useAppState } from "@/lib/store";

import { Icon } from "./Icon";

/** Presenter-only controls, opened by long-pressing the logo. */
export function DemoPanel({ onClose }: { onClose: () => void }) {
  const t = useT();
  const router = useRouter();
  const demoMode = useAppState((s) => s.demo.demoMode);
  const hasBackup = useAppState((s) => Boolean(s.demo.backupListing));
  // The newest product the owner listed, not one of the demo account's samples.
  const latest = useAppState((s) => s.listings.find((l) => !l.sample));
  const [saved, setSaved] = useState(false);
  const [noSale, setNoSale] = useState(false);

  const row =
    "flex w-full items-center justify-between gap-3 rounded-2xl bg-cream px-4 py-3.5 text-left text-[15px] font-semibold text-ink active:bg-sand";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40" onClick={onClose}>
      <div
        className="rise w-full max-w-[440px] rounded-t-3xl bg-card p-4 pb-[max(env(safe-area-inset-bottom),20px)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-deep">{t("demoPanel")}</h2>
          <button type="button" onClick={onClose} aria-label={t("close")} className="grid size-9 place-items-center rounded-full bg-cream">
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            className={row}
            onClick={() => {
              const id = simulateSale();
              if (id) {
                onClose();
                router.push("/home");
              } else setNoSale(true);
            }}
          >
            <span>{noSale ? t("simulateSaleNone") : t("simulateSale")}</span>
            <Icon name="label" size={20} className="text-accent" />
          </button>

          <label className={row}>
            <span>
              {t("demoMode")}
              <span className="block text-[13px] font-normal text-muted">
                {t("demoModeSub")}
                {hasBackup ? " ✓" : ""}
              </span>
            </span>
            <input
              type="checkbox"
              className="size-6 accent-teal"
              checked={demoMode}
              onChange={(e) => setState((s) => ({ ...s, demo: { ...s.demo, demoMode: e.target.checked } }))}
            />
          </label>

          <button
            type="button"
            className={row}
            disabled={!latest}
            onClick={() => setSaved(saveBackupFromLatest())}
          >
            <span>
              {t("saveBackup")}
              {latest && (
                <span className="block text-[13px] font-normal text-muted">
                  {latest.draft.item_name.es} · {latest.draftSource === "ai" ? "AI" : "backup"}
                </span>
              )}
            </span>
            {saved ? <Icon name="check" size={20} className="text-ok" /> : <Icon name="copy" size={20} />}
          </button>

          <button
            type="button"
            className={row}
            onClick={async () => {
              await enterDemoAccount();
              onClose();
              router.push("/home");
            }}
          >
            <span>{t("loadDemo")}</span>
            <Icon name="chevron" size={20} />
          </button>

          <details className="rounded-2xl bg-cream px-4 py-3 text-[14px] text-muted">
            <summary className="font-semibold text-ink">Script</summary>
            <p className="mt-2 leading-relaxed">{DEMO_SCRIPT}</p>
          </details>

          <button
            type="button"
            className={`${row} text-accent-ink`}
            onClick={() => {
              if (window.confirm(t("resetAll") + "?")) {
                resetAll();
                onClose();
                router.push("/");
              }
            }}
          >
            <span>{t("resetAll")}</span>
            <Icon name="close" size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
