"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

import { ConfirmSheet } from "@/components/ConfirmSheet";
import { Icon } from "@/components/Icon";
import { ListingEditor } from "@/components/ListingEditor";
import { Screen, TopBar } from "@/components/ui";
import { useHelpContext } from "@/lib/help";
import { useLang, useT } from "@/lib/i18n";
import { deleteListing, saveDraft } from "@/lib/listings";
import { updateListing, useAppState } from "@/lib/store";
import { PLATFORM_IDS } from "@/lib/types";

/** Edit an existing product, or delete it. */
export default function EditListing() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const t = useT();
  const lang = useLang();
  const listing = useAppState((s) => s.listings.find((l) => l.id === id));
  const profile = useAppState((s) => s.profile);
  const [confirmDelete, setConfirmDelete] = useState(false);
  useHelpContext({ screen: "item", item: listing?.draft.item_name[lang] });

  if (!listing) {
    return (
      <Screen>
        <TopBar back="/products" />
      </Screen>
    );
  }

  return (
    <Screen>
      <TopBar back={`/item/${listing.id}`} />
      <ListingEditor
        key={listing.id}
        draft={listing.draft}
        photo={listing.photo}
        profile={profile}
        heading={t("editProduct")}
        productType={listing.productType}
        priceResearch={listing.priceResearch}
        onPriceResearch={(priceResearch) => updateListing(listing.id, (l) => ({ ...l, priceResearch }))}
        onSave={(draft, photo, staleLang) => {
          saveDraft(listing.id, draft, photo);
          if (!staleLang) router.push(`/item/${listing.id}`);
        }}
        footer={
          <>
            <p className="rounded-xl bg-cream px-3 py-2 text-[13px] leading-relaxed text-muted">{t("storesUpdateNote")}</p>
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
          </>
        }
      />

      {confirmDelete && (
        <ConfirmSheet
          title={t("deleteTitle")}
          body={t("deleteBody")}
          note={PLATFORM_IDS.some((p) => listing.platforms[p] === "sold") ? t("deleteSoldNote") : undefined}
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
