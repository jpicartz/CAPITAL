"use client";

import Link from "next/link";

import { ChannelStatus } from "@/components/Channels";
import { Icon } from "@/components/Icon";
import { Page, PlatformMark, btn } from "@/components/ui";
import { useHelpContext } from "@/lib/help";
import { useLang, useT } from "@/lib/i18n";
import { PLATFORMS } from "@/lib/platforms";
import { useAppState } from "@/lib/store";

export default function Business() {
  const t = useT();
  const lang = useLang();
  const profile = useAppState((s) => s.profile);
  const account = useAppState((s) => s.account);
  const channels = useAppState((s) => s.channels);
  useHelpContext({ screen: "business" });
  if (!profile) return null;
  const live = PLATFORMS.filter((p) => channels[p.id]).length;

  return (
    <Page
      title={t("businessTitle")}
      action={
        <Link href="/onboarding" className={`${btn.ghost} py-2.5`}>
          <Icon name="edit" size={17} />
          {t("edit")}
        </Link>
      }
    >
      <div className="rise grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-line bg-card p-6">
          <div className="flex items-center gap-4">
            <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-deep text-cream">
              <Icon name="store" size={30} />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-[22px] font-bold text-deep">{profile.businessName}</h2>
              <p className="text-[15px] font-medium text-teal">{profile.businessType}</p>
              <p className="mt-0.5 flex items-center gap-1 text-[14px] text-muted">
                <Icon name="pin" size={15} />
                {profile.location}
              </p>
            </div>
          </div>
          <dl className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
            <div>
              <dt className="text-[12px] font-bold uppercase tracking-wide text-muted">{t("obName")}</dt>
              <dd className="mt-1 text-[16px] text-ink">{profile.name}</dd>
            </div>
            <div>
              <dt className="text-[12px] font-bold uppercase tracking-wide text-muted">{t("fieldEmail")}</dt>
              <dd className="mt-1 truncate text-[16px] text-ink">{account?.email ?? profile.email}</dd>
            </div>
            <div>
              <dt className="text-[12px] font-bold uppercase tracking-wide text-muted">{t("whatISell")}</dt>
              <dd className="mt-1 text-[16px] text-ink">{profile.businessType}</dd>
            </div>
            <div>
              <dt className="text-[12px] font-bold uppercase tracking-wide text-muted">{t("obLanguage")}</dt>
              <dd className="mt-1 text-[16px] text-ink">{profile.language === "es" ? "Español" : "English"}</dd>
            </div>
          </dl>
        </section>

        <section>
          <h2 className="text-[20px] font-bold text-deep">{t("channelsTitle")}</h2>
          <p className="text-[14px] text-muted">{t("channelsLive", { n: live, total: PLATFORMS.length })}</p>
          <ul className="mt-3 flex flex-col gap-2">
            {PLATFORMS.map((p) => (
              <li key={p.id}>
                <Link href="/channels" className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3 transition hover:border-deep/25">
                  <PlatformMark id={p.id} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold text-ink">{p.name}</span>
                    <span className="block truncate text-[13px] text-muted">{p.blurb[lang]}</span>
                  </span>
                  <ChannelStatus id={p.id} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Page>
  );
}
