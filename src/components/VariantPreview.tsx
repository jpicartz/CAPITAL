"use client";

import { useLang, useT } from "@/lib/i18n";
import { buildVariant, listingLangFor, platformMeta } from "@/lib/platforms";
import type { ListingDraft } from "@/lib/schema";
import { useAppState } from "@/lib/store";
import type { PlatformId } from "@/lib/types";

/** How the listing looks once reshaped for one store. */
export function VariantPreview({ id, draft }: { id: PlatformId; draft: ListingDraft }) {
  const t = useT();
  const uiLang = useLang();
  const profile = useAppState((s) => s.profile);
  const fields = buildVariant(id, draft, profile, uiLang);
  const listingLang = listingLangFor(id, profile?.language ?? "es");
  const langName = t(listingLang === "es" ? "langEs" : "langEn");
  const global = platformMeta(id).listingLang !== "owner" && listingLang !== profile?.language;

  return (
    <div className="rise mt-3 rounded-2xl bg-cream p-3">
      <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-teal/12 px-2.5 py-1 text-[12px] font-bold text-teal">
        {global ? t("langNoteGlobal", { lang: langName }) : t("listingLang", { lang: langName })}
      </p>
      <dl className="flex flex-col gap-2">
        {fields.map((f) => (
          <div key={f.key}>
            <dt className="text-[12px] font-bold uppercase tracking-wide text-muted">{f.label}</dt>
            <dd className={`text-[14px] leading-snug text-ink ${f.multiline ? "whitespace-pre-line" : ""} ${f.key === "description" ? "line-clamp-4" : ""}`}>
              {f.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
