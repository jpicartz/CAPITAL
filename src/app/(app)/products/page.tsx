"use client";

import Link from "next/link";

import { Icon } from "@/components/Icon";
import { ProductCard } from "@/components/Products";
import { Page, btn } from "@/components/ui";
import { useHelpContext } from "@/lib/help";
import { useT } from "@/lib/i18n";
import { useAppState } from "@/lib/store";

export default function Products() {
  const t = useT();
  const listings = useAppState((s) => s.listings);
  useHelpContext({ screen: "products" });

  return (
    <Page
      title={t("navProducts")}
      sub={listings.length ? t("productsCount", { n: listings.length }) : t("productsSub")}
      action={
        <Link href="/sell" className={`${btn.primarySm} max-sm:hidden`}>
          <Icon name="plusCircle" size={20} />
          {t("listProduct")}
        </Link>
      }
    >
      {listings.length === 0 ? (
        <div className="rise flex flex-col items-center rounded-3xl border border-dashed border-line bg-card px-6 py-14 text-center">
          <span className="grid size-16 place-items-center rounded-2xl bg-teal/12 text-teal">
            <Icon name="camera" size={30} />
          </span>
          <h2 className="mt-5 text-[22px] font-bold text-deep">{t("productsEmptyTitle")}</h2>
          <p className="mt-2 max-w-[380px] text-[16px] leading-relaxed text-muted">{t("productsEmptySub")}</p>
          <Link href="/sell" className={`${btn.accentSm} mt-6`}>
            {t("listProduct")}
          </Link>
        </div>
      ) : (
        <div className="rise grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-5">
          {listings.map((l) => (
            <ProductCard key={l.id} listing={l} />
          ))}
        </div>
      )}
    </Page>
  );
}
