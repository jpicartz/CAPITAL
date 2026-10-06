"use client";

import { useParams, useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { ConfirmSheet } from "@/components/ConfirmSheet";
import { Icon } from "@/components/Icon";
import { Screen, TopBar, btn } from "@/components/ui";
import { translateFields } from "@/lib/ai";
import { currencyFor } from "@/lib/answers";
import { useHelpContext } from "@/lib/help";
import { useLang, useT } from "@/lib/i18n";
import { preparePhoto } from "@/lib/image";
import { deleteListing, saveDraft } from "@/lib/listings";
import { useAppState } from "@/lib/store";
import { PLATFORM_IDS, type Lang, type Listing, type Profile } from "@/lib/types";

const CURRENCIES = ["UYU", "USD", "ARS", "MXN", "BRL", "CLP", "COP", "PEN", "EUR"];

interface Detail {
  key: string;
  es: string;
  en: string;
}

export default function EditListing() {
  const { id } = useParams<{ id: string }>();
  const listing = useAppState((s) => s.listings.find((l) => l.id === id));
  const profile = useAppState((s) => s.profile);
  if (!listing) {
    return (
      <Screen>
        <TopBar back="/products" />
      </Screen>
    );
  }
  return <EditForm key={listing.id} listing={listing} profile={profile} />;
}

function EditForm({ listing, profile }: { listing: Listing; profile: Profile | null }) {
  const router = useRouter();
  const t = useT();
  const uiLang = useLang();
  const original = listing.draft;
  const ownerLang: Lang = profile?.language ?? uiLang;
  const other = (l: Lang): Lang => (l === "es" ? "en" : "es");
  const langName = (l: Lang) => t(l === "es" ? "langEs" : "langEn");
  useHelpContext({ screen: "item", item: original.item_name[uiLang] });

  const [lang, setLang] = useState<Lang>(ownerLang);
  const [title, setTitle] = useState({ ...original.title });
  const [description, setDescription] = useState({ ...original.description });
  const [details, setDetails] = useState<Detail[]>(original.attributes.map((a) => ({ ...a })));
  const [amount, setAmount] = useState(original.price.amount != null ? String(original.price.amount) : "");
  const [currency, setCurrency] = useState(original.price.currency ?? currencyFor("", profile));
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);

  const hasOpenOrder = PLATFORM_IDS.some((p) => listing.platforms[p] === "sold");
  const currencies = Array.from(new Set([currency, ...CURRENCIES]));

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
    let failedLang: Lang | null = null;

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
        failedLang = to;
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
    saveDraft(
      listing.id,
      {
        ...original,
        title: next.title,
        description: next.description,
        attributes,
        price,
        // A question that's now answered by the edit stops being "missing".
        missing: original.missing.filter((m) => (m.field === "price" ? price.amount == null : !present.has(m.field))),
      },
      photo ?? undefined,
    );
    setBusy(null);

    if (failedLang) {
      setTitle(next.title);
      setDescription(next.description);
      setDetails(next.details);
      setNotice(t("savedNoTranslate", { lang: langName(failedLang) }));
    } else {
      router.push(`/item/${listing.id}`);
    }
  };

  const input = "w-full rounded-2xl border border-line bg-card px-4 py-3.5 text-[17px] outline-none transition focus:border-teal";

  return (
    <Screen>
      <TopBar back={`/item/${listing.id}`} />
      <section className="rise mt-3 flex flex-1 flex-col gap-5">
        <div>
          <h1 className="text-[28px] font-bold leading-tight tracking-tight text-deep">{t("editProduct")}</h1>
          <p className="mt-1 text-[15px] leading-relaxed text-muted">{t("editHint", { other: langName(other(ownerLang)) })}</p>
        </div>

        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
          <img src={photo ?? listing.photo} alt="" className="size-20 shrink-0 rounded-2xl object-cover" />
          <input
            ref={photoInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) setPhoto((await preparePhoto(file)).thumb);
            }}
          />
          <button type="button" className={btn.ghost} onClick={() => photoInput.current?.click()}>
            <Icon name="camera" size={18} />
            {t("changePhoto")}
          </button>
        </div>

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

        <label className="block">
          <span className="mb-1.5 block text-[15px] font-semibold text-ink">{t("fieldDescription")}</span>
          <textarea
            value={description[lang]}
            onChange={(e) => setDescription({ ...description, [lang]: e.target.value })}
            rows={6}
            className={`${input} resize-none leading-relaxed`}
          />
        </label>

        <div className="grid grid-cols-[1fr_auto] gap-3">
          <label className="block">
            <span className="mb-1.5 block text-[15px] font-semibold text-ink">{t("price")}</span>
            <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="4500" className={input} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[15px] font-semibold text-ink">{t("fieldCurrency")}</span>
            <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={`${input} pr-8`}>
              {currencies.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>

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

        <p className="rounded-xl bg-cream px-3 py-2 text-[13px] leading-relaxed text-muted">{t("storesUpdateNote")}</p>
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

        <div className="border-t border-line pt-5">
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-2 text-[15px] font-semibold text-[#b42318] hover:underline"
          >
            <Icon name="close" size={18} />
            {t("deleteProduct")}
          </button>
        </div>
      </section>

      {confirmDelete && (
        <ConfirmSheet
          title={t("deleteTitle")}
          body={t("deleteBody")}
          note={hasOpenOrder ? t("deleteSoldNote") : undefined}
          confirmLabel={t("deleteConfirm")}
          onClose={() => setConfirmDelete(false)}
          onConfirm={() => {
            deleteListing(listing.id);
            router.replace("/products");
          }}
        />
      )}
    </Screen>
  );
}
