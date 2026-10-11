"use client";

import { useEffect, useRef, useState } from "react";

import { askHelp, type HelpTurn } from "@/lib/ai";
import { closeHelp, useHelp, type HelpScreen } from "@/lib/help";
import { useLang, useT } from "@/lib/i18n";
import { articleById } from "@/lib/knowledge";
import { PLATFORMS, platformMeta } from "@/lib/platforms";
import { useDictation, useSpeechSupported } from "@/lib/speech";
import { useAppState } from "@/lib/store";

import { Icon } from "./Icon";
import { ListenButton } from "./ui";

type SuggestionKey = Parameters<ReturnType<typeof useT>>[0];

const SUGGESTIONS: Record<HelpScreen, SuggestionKey[]> = {
  home: ["helpQ_home1", "helpQ_home2"],
  products: ["helpQ_sell1", "helpQ_home2"],
  item: ["helpQ_sell2", "helpQ_home2"],
  sell: ["helpQ_sell1", "helpQ_sell2"],
  price: ["helpQ_price1", "helpQ_price2"],
  post: ["helpQ_channels1", "helpQ_sell2"],
  ship: ["helpQ_ship1", "helpQ_ship2"],
  channels: ["helpQ_channels1", "helpQ_home2"],
  orders: ["helpQ_orders1", "helpQ_ship1"],
  analytics: ["helpQ_an1", "helpQ_an2"],
  help: ["helpQ_channels1", "helpQ_home2"],
  business: ["helpQ_home1", "helpQ_home2"],
  settings: ["helpQ_channels1", "helpQ_home1"],
};

interface Message {
  role: "user" | "assistant" | "error";
  text: string;
  sources?: string[];
  followUps?: string[];
}

/**
 * "Help me": ask anything, by voice or typing, and get a short answer in the
 * owner's language that knows which screen they're on. Mounted once in the
 * root layout so the conversation survives closing and reopening.
 */
export function HelpMe() {
  const { open, prefill, context } = useHelp();
  const t = useT();
  const lang = useLang();
  const profile = useAppState((s) => s.profile);
  const supported = useSpeechSupported();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const { listening, start, stop } = useDictation(lang, (text) => setDraft(text));

  // Opening with a pre-filled question (e.g. "Ask CAPITAL" on a platform)
  // puts it in the box, ready to send or edit.
  const [lastPrefill, setLastPrefill] = useState("");
  if (open && prefill && prefill !== lastPrefill) {
    setLastPrefill(prefill);
    setDraft(prefill);
  }
  if (!open && lastPrefill) setLastPrefill("");

  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeHelp();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages, busy]);

  if (!open) return null;

  const screenName = t(`screen_${context.screen}` as SuggestionKey);
  const platformName = context.platform ? platformMeta(context.platform).name : null;
  const helpLinks = context.platform ? [platformMeta(context.platform)] : PLATFORMS.slice(0, 3);

  const send = async (question: string) => {
    const q = question.trim();
    if (!q || busy) return;
    if (listening) stop();
    const history: HelpTurn[] = messages
      .filter((m) => m.role !== "error")
      .map((m) => ({ role: m.role as "user" | "assistant", text: m.text }));
    setMessages((m) => [...m, { role: "user", text: q }]);
    setDraft("");
    setBusy(true);
    try {
      const reply = await askHelp(
        q,
        history,
        {
          screen: context.screen,
          platform: context.platform,
          item: context.item,
          step: context.step,
          location: profile?.location,
          business: profile?.businessName,
        },
        lang,
      );
      setMessages((m) => [...m, { role: "assistant", text: reply.answer, sources: reply.source_ids, followUps: reply.follow_ups }]);
    } catch {
      setMessages((m) => [...m, { role: "error", text: t("helpFailed") }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/40 lg:items-stretch lg:justify-end" onClick={closeHelp}>
      <section
        role="dialog"
        aria-label={t("helpTitle")}
        className="rise flex max-h-[88dvh] w-full max-w-[520px] flex-col rounded-t-3xl bg-card lg:max-h-none lg:w-[440px] lg:rounded-none"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center gap-3 border-b border-line px-5 py-4">
          <span className="grid size-10 place-items-center rounded-xl bg-accent text-white">
            <Icon name="help" size={22} />
          </span>
          <div className="min-w-0">
            <h2 className="text-[18px] font-bold text-deep">{t("helpTitle")}</h2>
            <p className="truncate text-[13px] text-muted">
              {t("helpContext", { screen: screenName })}
              {platformName ? ` · ${platformName}` : ""}
            </p>
          </div>
          <button type="button" onClick={closeHelp} aria-label={t("close")} className="ml-auto grid size-9 place-items-center rounded-full bg-cream">
            <Icon name="close" size={18} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          <div className="rounded-2xl bg-cream px-4 py-3 text-[15px] leading-relaxed text-ink">{t("helpIntro")}</div>

          {messages.length === 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {SUGGESTIONS[context.screen].map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => send(t(key))}
                  className="rounded-full border border-line px-3 py-2 text-left text-[14px] font-medium text-deep hover:border-deep/30"
                >
                  {t(key)}
                </button>
              ))}
            </div>
          )}

          <div className="mt-3 flex flex-col gap-3">
            {messages.map((m, i) =>
              m.role === "user" ? (
                <p key={i} className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-deep px-4 py-2.5 text-[15px] text-white">
                  {m.text}
                </p>
              ) : m.role === "error" ? (
                <div key={i} className="rounded-2xl border border-accent/40 bg-peach/50 px-4 py-3 text-[15px] text-ink">
                  <p>{m.text}</p>
                  <div className="mt-2 flex flex-col gap-1.5">
                    {helpLinks.map((p) => (
                      <a key={p.id} href={p.helpUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-teal">
                        <Icon name="external" size={15} />
                        {p.name} · {t("officialHelp")}
                      </a>
                    ))}
                  </div>
                </div>
              ) : (
                <div key={i} className="max-w-[92%] rounded-2xl rounded-bl-md border border-line px-4 py-3">
                  <p className="text-[15px] leading-relaxed text-ink">{m.text}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <ListenButton text={m.text} lang={lang} compact />
                    {m.sources?.map((id) => {
                      const a = articleById(id);
                      return a ? (
                        <a key={id} href={a.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[12px] font-semibold text-teal">
                          <Icon name="globe" size={13} />
                          {a.title.split(":")[0]}
                        </a>
                      ) : null;
                    })}
                  </div>
                  {i === messages.length - 1 && m.followUps && m.followUps.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {m.followUps.map((f) => (
                        <button key={f} type="button" onClick={() => send(f)} className="rounded-full bg-cream px-3 py-1.5 text-left text-[13px] font-medium text-deep">
                          {f}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ),
            )}
            {busy && (
              <p className="flex items-center gap-2 text-[14px] text-muted">
                <span className="size-2 animate-ping rounded-full bg-accent" />
                {t("helpThinking")}
              </p>
            )}
          </div>
          <div ref={bottom} />
        </div>

        <form
          className="flex items-end gap-2 border-t border-line px-4 pb-[max(env(safe-area-inset-bottom),14px)] pt-3"
          onSubmit={(e) => {
            e.preventDefault();
            void send(draft);
          }}
        >
          <textarea
            ref={input}
            value={draft}
            rows={1}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send(draft);
              }
            }}
            placeholder={listening ? t("listening") : t("helpPlaceholder")}
            className="max-h-32 min-h-[48px] flex-1 resize-none rounded-2xl border border-line bg-cream/60 px-4 py-3 text-[16px] outline-none focus:border-teal"
          />
          {supported && (
            <button
              type="button"
              aria-label={t("dictate")}
              aria-pressed={listening}
              onClick={() => (listening ? stop() : start(draft))}
              className={`grid size-12 shrink-0 place-items-center rounded-full text-white ${listening ? "listening bg-accent" : "bg-deep"}`}
            >
              <Icon name={listening ? "stop" : "mic"} size={20} />
            </button>
          )}
          <button
            type="submit"
            aria-label={t("helpSend")}
            disabled={!draft.trim() || busy}
            className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-white disabled:bg-sand disabled:text-muted"
          >
            <Icon name="send" size={20} />
          </button>
        </form>
      </section>
    </div>
  );
}
