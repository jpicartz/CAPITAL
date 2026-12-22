"use client";

import { useRef, useState, type ReactNode } from "react";

import { improveDescription, translateFields } from "@/lib/ai";
import { convertPrice, loadRates } from "@/lib/fx";
import { currencyFor } from "@/lib/answers";
import { useLang, useT } from "@/lib/i18n";
import { preparePhoto } from "@/lib/image";
import { queryFromDraft, type PriceResearch } from "@/lib/pricing";
import type { ListingDraft } from "@/lib/schema";
import type { Lang, Profile } from "@/lib/types";

import { CurrencySelect } from "./CurrencySelect";
import { FxNote, type FxResult } from "./FxNote";
import { Icon } from "./Icon";
import { PriceResearchPanel } from "./PriceResearch";
import { btn } from "./ui";

interface Detail {
  key: string;
  es: string;
  en: string;
}

/**
 * Edit a listing's words, price, details and photo. The owner edits in the
 * language they're comfortable in; anything changed in only one language is
 * translated into the other with AI before saving.
 *
 * Used twice: on the review screen, right after the AI writes the listing
 * (nothing posted yet), and on an existing product's Edit screen.
 *
 * `onSave` gets the new draft, a new photo if one was picked, and the
 * language that couldn't be updated if translation failed (the editor then
 * stays open and says so; otherwise the parent can close it).
 */
export function ListingEditor({
  draft: original,
  photo: originalPhoto,
  profile,
  heading,
  productType,
  priceResearch,
  onPriceResearch,
  onSave,
  footer,
}: {
  draft: ListingDraft;
  photo: string;
  profile: Profile | null;
  heading: string;
  /** For price research: the product's type and what was last found, if anything. */
  productType?: string;
  priceResearch?: PriceResearch;
  onPriceResearch?: (research: PriceResearch) => void;
  onSave: (draft: ListingDraft, photo: string | undefined, staleLang: Lang | null) => void;
  footer?: ReactNode;
}) {
  const t = useT();
  const uiLang = useLang();
  const ownerLang: Lang = profile?.language ?? uiLang;
  const other = (l: Lang): Lang => (l === "es" ? "en" : "es");
  const langName = (l: Lang) => t(l === "es" ? "langEs" : "langEn");

  // Open on the language the screen is in: flipping to English and tapping
  // Edit should show the English text, not the owner's Spanish.
  const [lang, setLang] = useState<Lang>(uiLang);
  const [title, setTitle] = useState({ ...original.title });
  const [description, setDescription] = useState({ ...original.description });
  const [details, setDetails] = useState<Detail[]>(original.attributes.map((a) => ({ ...a })));
  const [amount, setAmount] = useState(original.price.amount != null ? String(original.price.amount) : "");
  const [currency, setCurrency] = useState(original.price.currency ?? currencyFor("", profile));
  // Whether the number in the price box is one the owner typed just now (then
  // picking a currency only says what it means) or an existing price (then
  // changing the currency converts it).
  const [typedPrice, setTypedPrice] = useState(false);
  const [fx, setFx] = useState<FxResult | null>(null);

  const changeCurrency = async (code: string) => {
    if (code === currency) return;
    // Going back to the currency it was converted from restores the original number exactly.
    if (fx?.kind === "converted" && code === fx.from.currency) {
      setAmount(String(fx.from.amount));
      setCurrency(code);
      setFx(null);
      return;
    }
    const value = Number(amount.replace(",", "."));
    const from = currency;
    setCurrency(code);
    if (typedPrice || !(value > 0)) {
      setFx(null);
      return;
    }
    try {
      const rates = await loadRates();
      const converted = convertPrice(value, from, code, rates);
      if (converted == null) throw new Error("no rate");
      setAmount(String(converted));
      setFx({ kind: "converted", from: { amount: value, currency: from }, to: { amount: converted, currency: code }, rates });
    } catch {
      setFx({ kind: "failed" });
    }
  };
  const [photo, setPhoto] = useState<string | null>(null);
  const [unreadable, setUnreadable] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [improving, setImproving] = useState(false);
  const [beforeImprove, setBeforeImprove] = useState<Record<Lang, string> | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);

  // Rewrites the description as selling copy, in both languages at once, from
  // what's on this screen right now (so edits made here count).
  const improve = async () => {
    setImproving(true);
    setNotice(null);
    try {
      const better = await improveDescription({
        lang,
        title: title[lang],
        description: description[lang],
        details: details.map((d) => d[lang]).filter((d) => d.trim()),
        category: original.category[lang],
        business: { name: profile?.businessName, type: profile?.businessType, location: profile?.location },
      });
      setBeforeImprove({ ...description });
      setDescription(better);
    } catch {
      setNotice(t("improveFailed"));
    } finally {
      setImproving(false);
    }
  };

  const save = async () => {
    // Which texts changed in only one language: those get translated into the other.
    const batches: Record<Lang, { key: string; text: string }[]> = { es: [], en: [] };
    const queue = (key: string, current: Record<Lang, string>, before: Record<Lang, string> | null) => {
      const changed = (l: Lang) => current[l].trim() !== (before?.[l] ?? "").trim();
      for (const l of ["es", "en"] as const) {
        if (current[l].trim() && changed(l) && !changed(other(l))) batches[l].push({ key, text: current[l] });
      }
    };
    queue("title", title, original.title);
    queue("description", description, original.description);
    details.forEach((d, i) => queue(`detail:${i}`, d, original.attributes.find((a) => a.key === d.key) ?? null));

    const next = {
      title: { ...title },
      description: { ...description },
      details: details.map((d) => ({ ...d })),
    };
    let staleLang: Lang | null = null;

    for (const from of ["es", "en"] as const) {
      if (batches[from].length === 0) continue;
      const to = other(from);
      setBusy(t("updatingOther", { lang: langName(to) }));
      try {
        const out = await translateFields(from, batches[from]);
        for (const [key, text] of Object.entries(out)) {
          if (key === "title") next.title[to] = text;
          else if (key === "description") next.description[to] = text;
          else if (key.startsWith("detail:")) next.details[Number(key.slice(7))][to] = text;
        }
      } catch {
        staleLang = to;
        // A new detail with no translation still shows something in both languages.
        next.details.forEach((d) => {
          if (!d[to].trim()) d[to] = d[from];
        });
      }
    }

    const parsed = Number(amount.replace(/\s/g, "").replace(",", "."));
    const price = amount.trim() && Number.isFinite(parsed) && parsed > 0 ? { amount: parsed, currency } : { amount: null, currency: null };
    const attributes = next.details.filter((d) => d.es.trim() || d.en.trim());
    const present = new Set(attributes.map((a) => a.key));
    setBusy(null);

    if (staleLang) {
      setTitle(next.title);
      setDescription(next.description);
      setDetails(next.details);
      setNotice(t("savedNoTranslate", { lang: langName(staleLang) }));
    }
    onSave(
      {
        ...original,
        title: next.title,
        description: next.description,
        attributes,
        price,
        // A question the edit answers stops being "missing".
        missing: original.missing.filter((m) => (m.field === "price" ? price.amount == null : !present.has(m.field))),
      },
      photo ?? undefined,
      staleLang,
    );
  };

  const input = "w-full min-w-0 rounded-2xl border border-line bg-card px-4 py-3.5 text-[17px] outline-none transition focus:border-teal";

  return (
    <section className="rise mt-3 flex flex-1 flex-col gap-5">
      <div>
        <h1 className="text-[28px] font-bold leading-tight tracking-tight text-deep">{heading}</h1>
        <p className="mt-1 text-[15px] leading-relaxed text-muted">{t("editHint", { other: langName(other(lang)) })}</p>
      </div>

      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
        <img src={photo ?? originalPhoto} alt="" className="size-20 shrink-0 rounded-2xl object-cover" />
        <input
          ref={photoInput}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            setUnreadable(false);
            try {
              setPhoto((await preparePhoto(file)).thumb);
            } catch {
              setUnreadable(true);
            }
          }}
        />
        <button type="button" className={btn.ghost} onClick={() => photoInput.current?.click()}>
          <Icon name="camera" size={18} />
          {t("changePhoto")}
        </button>
      </div>
      {unreadable && (
        <p role="alert" className="-mt-2 text-[15px] font-semibold text-accent-ink">
          {t("photoUnreadable")}
        </p>
      )}

      <div className="flex items-center gap-3">
        <span className="text-[14px] font-semibold text-muted">{t("editingIn")}</span>
        <div className="flex rounded-full border border-line bg-card p-0.5 text-[14px] font-bold">
          {(["es", "en"] as const).map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={lang === l}
              onClick={() => setLang(l)}
              className={`rounded-full px-4 py-1.5 transition ${lang === l ? "bg-deep text-cream" : "text-muted"}`}
            >
              {l === "es" ? "Español" : "English"}
            </button>
          ))}
        </div>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-[15px] font-semibold text-ink">{t("fieldTitle")}</span>
        <input value={title[lang]} onChange={(e) => setTitle({ ...title, [lang]: e.target.value })} className={input} />
      </label>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label htmlFor="edit-description" className="text-[15px] font-semibold text-ink">
            {t("fieldDescription")}
          </label>
          <div className="flex items-center gap-3">
            {beforeImprove && !improving && (
              <button
                type="button"
                className="text-[14px] font-semibold text-muted hover:underline"
                onClick={() => {
                  setDescription(beforeImprove);
                  setBeforeImprove(null);
                }}
              >
                {t("undo")}
              </button>
            )}
            <button
              type="button"
              onClick={improve}
              disabled={improving || (!description[lang].trim() && !title[lang].trim())}
              className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-2 text-[14px] font-semibold text-deep transition hover:bg-accent/90 active:scale-95 disabled:bg-sand disabled:text-muted"
            >
              {improving ? (
                <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <Icon name="sparkles" size={16} />
              )}
              {t("improveAI")}
            </button>
          </div>
        </div>
        <textarea
          id="edit-description"
          value={description[lang]}
          onChange={(e) => setDescription({ ...description, [lang]: e.target.value })}
          rows={9}
          disabled={improving}
          placeholder={improving ? t("improving") : undefined}
          className={`${input} resize-none leading-relaxed disabled:opacity-60`}
        />
        {improving && <p className="mt-1.5 text-[13px] font-medium text-accent-ink">{t("improving")}</p>}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
        <label className="block">
          <span className="mb-1.5 block text-[15px] font-semibold text-ink">{t("price")}</span>
          <input
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setTypedPrice(true);
              setFx(null);
            }}
            inputMode="decimal"
            placeholder="4500"
            className={input}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[15px] font-semibold text-ink">{t("fieldCurrency")}</span>
          <CurrencySelect value={currency} onChange={(code) => void changeCurrency(code)} profile={profile} className="w-full max-w-[220px]" />
        </label>
      </div>
      {fx && (
        <FxNote
          result={fx}
          onUndo={
            fx.kind === "converted"
              ? () => {
                  setAmount(String(fx.from.amount));
                  setCurrency(fx.from.currency);
                  setFx(null);
                }
              : undefined
          }
        />
      )}
      <PriceResearchPanel
        query={queryFromDraft(original, productType, ownerLang, currency)}
        profile={profile}
        saved={priceResearch}
        onResult={onPriceResearch}
        onUse={(value, code) => {
          setAmount(String(value));
          setCurrency(code);
          // A suggested price is an existing price: changing its currency converts it.
          setTypedPrice(false);
          setFx(null);
        }}
      />

      <div>
        <span className="mb-1.5 block text-[15px] font-semibold text-ink">{t("detailsLabel")}</span>
        <ul className="flex flex-col gap-2">
          {details.map((d, i) => (
            <li key={`${d.key}-${i}`} className="flex gap-2">
              <input
                value={d[lang]}
                onChange={(e) => setDetails(details.map((x, j) => (j === i ? { ...x, [lang]: e.target.value } : x)))}
                className={`${input} py-3 text-[16px]`}
              />
              <button
                type="button"
                aria-label={t("removeDetail")}
                onClick={() => setDetails(details.filter((_, j) => j !== i))}
                className="grid size-[50px] shrink-0 place-items-center rounded-2xl border border-line bg-card text-muted hover:text-accent-ink"
              >
                <Icon name="close" size={18} />
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className={`${btn.quiet} mt-3`}
          onClick={() => setDetails([...details, { key: `extra_${Date.now()}`, es: "", en: "" }])}
        >
          <Icon name="plus" size={18} />
          {t("addDetail")}
        </button>
      </div>

      {notice && <p className="rounded-xl bg-peach/70 px-3 py-2 text-[14px] leading-relaxed text-accent-ink">{notice}</p>}

      <div className="sticky bottom-0 -mx-4 bg-gradient-to-t from-cream via-cream to-cream/0 px-4 pb-2 pt-4">
        <button type="button" className={btn.primary} disabled={Boolean(busy) || !title[lang].trim()} onClick={save}>
          {busy ? (
            <>
              <span className="size-5 animate-spin rounded-full border-2 border-cream border-t-transparent" />
              {busy}
            </>
          ) : (
            <>
              <Icon name="check" size={20} />
              {t("saveProfile")}
            </>
          )}
        </button>
      </div>

      {footer}
    </section>
  );
}
