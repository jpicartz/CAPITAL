"use client";

import { Icon } from "@/components/Icon";
import { Page, PlatformMark, btn } from "@/components/ui";
import { openHelp, useHelpContext } from "@/lib/help";
import { useLang, useT } from "@/lib/i18n";
import { ARTICLES, articleTitle } from "@/lib/knowledge";
import { PLATFORMS } from "@/lib/platforms";

/** Platform help: each store's official help center, our summaries, and "Ask CAPITAL". */
export default function PlatformHelp() {
  const t = useT();
  const lang = useLang();
  useHelpContext({ screen: "help" });

  return (
    <Page title={t("platformHelpTitle")} sub={t("platformHelpSub")}>
      <div className="rise flex flex-col gap-3 lg:gap-4">
        {PLATFORMS.map((p) => {
          const guides = ARTICLES.filter((a) => a.platform === p.id);
          return (
            <section key={p.id} className="rounded-2xl border border-line bg-card p-5">
              <div className="flex items-start gap-4">
                <PlatformMark id={p.id} size={52} />
                <div className="min-w-0 flex-1">
                  <h2 className="text-[19px] font-bold text-ink">{p.name}</h2>
                  <p className="text-[15px] text-muted">{p.blurb[lang]}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <a href={p.helpUrl} target="_blank" rel="noopener noreferrer" className={`${btn.ghost} py-2.5`}>
                      <Icon name="external" size={17} />
                      {t("officialHelp")}
                    </a>
                    <button
                      type="button"
                      className={btn.primarySm}
                      onClick={() => openHelp(t("askAbout", { platform: p.name }), { screen: "help", platform: p.id })}
                    >
                      <Icon name="message" size={17} />
                      {t("askCapital")}
                    </button>
                  </div>
                  {guides.length > 0 && (
                    <ul className="mt-4 flex flex-col gap-1.5 border-t border-line pt-3">
                      {guides.map((a) => (
                        <li key={a.id}>
                          <a href={a.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-teal hover:underline">
                            <Icon name="globe" size={14} />
                            {articleTitle(a, lang).split(": ").slice(1).join(": ") || articleTitle(a, lang)}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </Page>
  );
}
