"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { CurrencySelect } from "@/components/CurrencySelect";
import { DemoPanel } from "@/components/DemoPanel";
import { Icon } from "@/components/Icon";
import { LangToggle, Page, btn } from "@/components/ui";
import { logOut } from "@/lib/account";
import { useHelpContext } from "@/lib/help";
import { useLang, useT } from "@/lib/i18n";
import { localCurrency } from "@/lib/answers";
import { convertPrice, loadRates, rateLabel, type Rates } from "@/lib/fx";
import { resetAll, setState, useAppState } from "@/lib/store";

export default function Settings() {
  const router = useRouter();
  const t = useT();
  const lang = useLang();
  const account = useAppState((s) => s.account);
  const profile = useAppState((s) => s.profile);
  const [demo, setDemo] = useState(false);
  useHelpContext({ screen: "settings" });

  const row = "flex items-center justify-between gap-4 rounded-2xl border border-line bg-card p-5";

  return (
    <Page title={t("settingsTitle")}>
      <div className="rise flex max-w-[680px] flex-col gap-3">
        <Link href="/business" className={`${row} hover:border-deep/25`}>
          <span>
            <span className="flex items-center gap-3 text-[16px] font-semibold text-ink">
              <Icon name="store" size={20} />
              {t("navBusiness")}
            </span>
            <span className="mt-1 block pl-8 text-[14px] text-muted">{profile?.businessName || t("businessSub")}</span>
          </span>
          <Icon name="chevron" size={20} className="text-muted" />
        </Link>

        <div className={row}>
          <span className="flex items-center gap-3 text-[16px] font-semibold text-ink">
            <Icon name="globe" size={20} />
            {t("language")}
          </span>
          <LangToggle lang={lang} />
        </div>

        <div className={`${row} flex-wrap`}>
          <span>
            <span className="flex items-center gap-3 text-[16px] font-semibold text-ink">
              <Icon name="label" size={20} />
              {t("preferredCurrency")}
            </span>
            <span className="mt-1 block pl-8 text-[14px] text-muted">{t("preferredCurrencySub")}</span>
          </span>
          <CurrencySelect
            allowAuto
            value={profile?.currency ?? ""}
            profile={profile}
            onChange={(code) =>
              setState((s) => (s.profile ? { ...s, profile: { ...s.profile, currency: code || undefined } } : s))
            }
            className="max-w-full"
          />
          <ConvertProducts target={profile?.currency || localCurrency(profile)} />
        </div>

        <div className={`${row} flex-col items-stretch`}>
          <span className="flex items-center gap-3 text-[16px] font-semibold text-ink">
            <Icon name="user" size={20} />
            {t("account")}
          </span>
          <div>
            <p className="text-[16px] text-ink">{account?.name}</p>
            <p className="text-[14px] text-muted">{account?.email}</p>
          </div>
          <p className="rounded-xl bg-cream px-3 py-2 text-[13px] leading-relaxed text-muted">{t("accountNote")}</p>
          <button
            type="button"
            className={`${btn.ghost} w-full`}
            onClick={() => {
              logOut();
              router.replace("/login");
            }}
          >
            <Icon name="logout" size={18} />
            {t("logOut")}
          </button>
        </div>

        <button type="button" className={`${row} text-left hover:border-deep/25`} onClick={() => setDemo(true)}>
          <span>
            <span className="flex items-center gap-3 text-[16px] font-semibold text-ink">
              <Icon name="sparkles" size={20} />
              {t("demoTools")}
            </span>
            <span className="mt-1 block pl-8 text-[14px] text-muted">{t("demoToolsSub")}</span>
          </span>
          <Icon name="chevron" size={20} className="text-muted" />
        </button>

        <button
          type="button"
          className={`${row} text-left text-[16px] font-semibold text-accent-ink hover:border-accent/40`}
          onClick={() => {
            if (window.confirm(`${t("resetAll")}?`)) {
              resetAll();
              router.replace("/");
            }
          }}
        >
          {t("resetAll")}
          <Icon name="close" size={20} />
        </button>
      </div>
      {demo && <DemoPanel onClose={() => setDemo(false)} />}
    </Page>
  );
}

/**
 * Changing the currency of your prices sets it for new products. Products
 * already priced in another currency are offered a conversion at today's
 * rate, with an undo, instead of silently keeping their old currency.
 */
function ConvertProducts({ target }: { target: string }) {
  const t = useT();
  const lang = useLang();
  const listings = useAppState((s) => s.listings);
  const [done, setDone] = useState<{ target: string; count: number; rates: Rates; before: Record<string, { amount: number; currency: string }> } | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const others = listings.filter((l) => l.draft.price.amount != null && l.draft.price.currency && l.draft.price.currency !== target);

  if (done && done.target === target) {
    const from = Object.values(done.before)[0]?.currency ?? target;
    return (
      <div className="w-full rounded-md bg-active px-3 py-2.5 text-[14px] text-ink" role="status">
        {t("fxBulkDone", { n: done.count, currency: target, rate: rateLabel(from, target, done.rates, lang) })}{" "}
        <button
          type="button"
          className="font-semibold text-teal"
          onClick={() => {
            setState((s) => ({
              ...s,
              listings: s.listings.map((l) => (done.before[l.id] ? { ...l, draft: { ...l.draft, price: done.before[l.id] } } : l)),
            }));
            setDone(null);
          }}
        >
          {t("undo")}
        </button>
      </div>
    );
  }

  if (others.length === 0) return null;

  const convertAll = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const rates = await loadRates();
      const before: Record<string, { amount: number; currency: string }> = {};
      setState((s) => ({
        ...s,
        listings: s.listings.map((l) => {
          const { amount, currency } = l.draft.price;
          if (amount == null || !currency || currency === target) return l;
          const converted = convertPrice(amount, currency, target, rates);
          if (converted == null) return l;
          before[l.id] = { amount, currency };
          return { ...l, draft: { ...l.draft, price: { amount: converted, currency: target } } };
        }),
      }));
      setDone({ target, count: Object.keys(before).length, rates, before });
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="w-full rounded-md border border-line bg-cream px-3 py-3 text-[14px] text-ink">
      <p>{others.length === 1 ? t("fxBulk1") : t("fxBulk", { n: others.length })}</p>
      <button type="button" className={`${btn.primarySm} mt-2`} disabled={busy} onClick={() => void convertAll()}>
        {busy ? "…" : t("fxBulkCta", { currency: target })}
      </button>
      {failed && <p className="mt-2 text-[13px] text-accent-ink">{t("fxFailed")}</p>}
    </div>
  );
}
