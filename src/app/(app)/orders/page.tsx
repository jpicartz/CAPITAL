"use client";

import Link from "next/link";

import { Icon } from "@/components/Icon";
import { Page, PlatformMark } from "@/components/ui";
import { useHelpContext } from "@/lib/help";
import { useLang, useT } from "@/lib/i18n";
import { platformMeta } from "@/lib/platforms";
import { useAppState } from "@/lib/store";

export default function Orders() {
  const t = useT();
  const lang = useLang();
  const listings = useAppState((s) => s.listings);
  const orders = listings.filter((l) => l.sale);
  useHelpContext({ screen: "orders" });

  return (
    <Page title={t("ordersTitle")} sub={t("ordersSub")}>
      {orders.length === 0 ? (
        <div className="rise flex flex-col items-center rounded-3xl border border-dashed border-line bg-card px-6 py-14 text-center">
          <span className="grid size-16 place-items-center rounded-2xl bg-peach text-accent-ink">
            <Icon name="bag" size={30} />
          </span>
          <h2 className="mt-5 text-[22px] font-bold text-deep">{t("ordersEmptyTitle")}</h2>
          <p className="mt-2 max-w-[380px] text-[16px] leading-relaxed text-muted">{t("ordersEmptySub")}</p>
        </div>
      ) : (
        <ul className="rise flex flex-col gap-3">
          {orders.map((l) => {
            const sale = l.sale!;
            const shipped = l.platforms[sale.platform] === "shipped";
            return (
              <li key={l.id}>
                <Link
                  href={`/item/${l.id}/ship`}
                  className="flex items-center gap-4 rounded-2xl border border-line bg-card p-3 pr-4 transition hover:border-deep/25 hover:shadow-sm"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
                  <img src={l.photo} alt="" className="size-16 shrink-0 rounded-xl object-cover lg:size-20" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[16px] font-bold text-ink">{l.draft.title[lang]}</span>
                    <span className="mt-0.5 flex items-center gap-2 text-[14px] text-muted">
                      <PlatformMark id={sale.platform} size={20} />
                      <span className="truncate">
                        {platformMeta(sale.platform).name} · {sale.orderNumber} · {sale.buyerName}, {sale.buyerCity}
                      </span>
                    </span>
                  </span>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-[13px] font-bold ${shipped ? "bg-ok/12 text-ok" : "bg-accent text-white"}`}>
                    {shipped ? t("status_shipped") : t("toShip")}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Page>
  );
}
