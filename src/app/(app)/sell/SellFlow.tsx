"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Icon } from "@/components/Icon";
import { VariantPreview } from "@/components/VariantPreview";
import { ChannelStatus } from "@/components/Channels";
import { ListingEditor } from "@/components/ListingEditor";
import { FxNote } from "@/components/FxNote";
import { CurrencyChips, usePriceEntry } from "@/components/PriceInput";
import { PriceResearchPanel } from "@/components/PriceResearch";
import { AskLink, Card, ListenButton, MicButton, PlatformMark, Screen, TopBar, btn } from "@/components/ui";
import { demoListing, errorReason, generateListing, translateFields, understandItem } from "@/lib/ai";
import { applyAnswer, readbackFor } from "@/lib/answers";
import { useHelpContext } from "@/lib/help";
import { lowerFirst, useLang, useT } from "@/lib/i18n";
import { preparePhoto, type PreparedPhoto } from "@/lib/image";
import { PLATFORMS, formatPrice, platformMeta } from "@/lib/platforms";
import { queryFromDraft, type PriceResearch } from "@/lib/pricing";
import { completeness, type Interview, type Understanding } from "@/lib/productTypes";
import { publishTo } from "@/lib/publish";
import type { ListingDraft } from "@/lib/schema";
import { useDictation, useSpeechSupported } from "@/lib/speech";
import { getState, newId, setState, useAppState } from "@/lib/store";
import { isPlatformId, type PlatformId } from "@/lib/types";

import { InterviewStep } from "./Interview";

type Step = "photo" | "speak" | "understanding" | "questions" | "building" | "failed" | "review" | "edit" | "where" | "posting";

export function SellFlow() {
  const router = useRouter();
  const params = useSearchParams();
  const preselected = isPlatformId(params.get("platform")) ? (params.get("platform") as PlatformId) : null;

  const [step, setStep] = useState<Step>("photo");
  const [photo, setPhoto] = useState<PreparedPhoto | null>(null);
  const [transcript, setTranscript] = useState("");
  // The first look (type, what was said, what to ask) and what the owner answered.
  const [understanding, setUnderstanding] = useState<Understanding | null>(null);
  const [interview, setInterview] = useState<Interview | undefined>(undefined);
  const understoodFor = useRef("");
  const [priceResearch, setPriceResearch] = useState<PriceResearch | undefined>(undefined);
  const [draft, setDraft] = useState<ListingDraft | null>(null);
  const [original, setOriginal] = useState<ListingDraft | null>(null);
  const [source, setSource] = useState<"ai" | "backup">("ai");
  const [listingId, setListingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<PlatformId[]>(preselected ? [preselected] : []);
  const [failure, setFailure] = useState<unknown>(null);
  const [connecting, setConnecting] = useState<PlatformId[]>([]);
  const lang = useLang();
  const t = useT();
  const profile = useAppState((s) => s.profile);

  // Tell "Help me" where the owner is: the price question gets price help.
  const asksPrice =
    (step === "review" && Boolean(draft?.missing.some((m) => m.field === "price"))) ||
    (step === "questions" && understanding?.priceKnown === false);
  useHelpContext({
    screen: asksPrice ? "price" : step === "where" || step === "posting" ? "post" : "sell",
    platform: preselected ?? undefined,
    item: draft?.item_name[lang],
  });

  // Each step is a new screen; don't carry the last one's scroll position.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  const show = (value: ListingDraft, from: "ai" | "backup") => {
    setDraft(value);
    setOriginal(value);
    setSource(from);
    setStep("review");
  };

  const build = async (asked?: Interview) => {
    if (!photo) return;
    setInterview(asked);
    setStep("building");
    try {
      const result = await generateListing(photo.upload, transcript, getState().profile, asked);
      show(result.value, result.source);
    } catch (error) {
      setFailure(error);
      setStep("failed");
    }
  };

  /** The first look. Same photo and words as last time: go straight back to the questions. */
  const understand = async () => {
    if (!photo) return;
    const key = `${photo.upload.length}:${transcript}`;
    if (understanding && understoodFor.current === key) {
      setStep("questions");
      return;
    }
    setStep("understanding");
    try {
      const result = await understandItem(photo.upload, transcript, getState().profile);
      understoodFor.current = key;
      setUnderstanding(result.value);
      // Nothing left to ask: don't make the owner tap through an empty screen.
      if (result.value.questions.length === 0 && result.value.priceKnown) {
        const lang = getState().profile?.language ?? "es";
        void build({
          productType: result.value.productType,
          known: result.value.known.map((k) => ({ field: k.field, fact: k[lang] })),
          answers: [],
          skipped: [],
        });
      } else {
        setStep("questions");
      }
    } catch (error) {
      // The questions are a head start, not a gate: write the listing from the
      // photo and words alone, and let it ask what it still needs afterwards.
      console.warn("Understand step failed; writing without questions:", error);
      setUnderstanding(null);
      void build(undefined);
    }
  };

  const approve = () => {
    if (!draft || !original || !photo) return;
    const id = newId();
    setState((s) => ({
      ...s,
      listings: [
        {
          id,
          createdAt: Date.now(),
          photo: photo.thumb,
          transcript,
          draft,
          originalDraft: original,
          draftSource: source,
          productType: interview?.productType ?? understanding?.productType,
          understanding: understanding ?? undefined,
          priceResearch: priceResearch?.currency === draft.price.currency ? priceResearch : undefined,
          platforms: {},
          guidedCopied: {},
        },
        ...s.listings,
      ],
    }));
    setListingId(id);
    setStep("where");
  };

  const post = () => {
    if (!listingId) return;
    const channels = getState().channels;
    setConnecting(selected.filter((p) => !channels[p] && platformMeta(p).mode === "connected"));
    setStep("posting");
  };

  const back: Record<Step, string | (() => void) | undefined> = {
    photo: "/home",
    speak: () => setStep("photo"),
    understanding: undefined,
    questions: () => setStep("speak"),
    building: undefined,
    failed: () => setStep(understanding ? "questions" : "speak"),
    review: () => setStep(understanding ? "questions" : "speak"),
    edit: () => setStep("review"),
    where: undefined,
    posting: undefined,
  };

  // On a laptop the photo stays beside the work while the owner describes, answers and reviews.
  const besidePhoto = photo && ["speak", "questions", "review", "edit", "where"].includes(step);

  return (
    <Screen wide>
      <TopBar back={back[step]} />
      <StepRail step={step} />
      {preselected && step !== "posting" && (
        <div className="mt-3 inline-flex w-fit items-center gap-2 rounded-full border border-line bg-card py-1 pl-1 pr-3 text-[13px] font-semibold text-ink">
          <PlatformMark id={preselected} size={22} />
          <SellingOn platform={preselected} />
        </div>
      )}

      <div
        className={`flex flex-1 flex-col ${
          besidePhoto ? "lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-14" : "lg:mx-auto lg:w-full lg:max-w-[640px]"
        }`}
      >
      {besidePhoto && photo && (
        <aside className="hidden lg:sticky lg:top-8 lg:mt-6 lg:block">
          {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
          <img src={photo.thumb} alt="" className="aspect-[4/5] w-full border-b-4 border-accent object-cover" />
          {draft && <p className="mt-3 text-[16px] text-muted">{draft.title[lang]}</p>}
        </aside>
      )}
      <div className="flex min-w-0 flex-1 flex-col">

      {step === "photo" && <PhotoStep photo={photo} onPhoto={setPhoto} onNext={() => setStep("speak")} />}
      {step === "speak" && photo && (
        <SpeakStep photo={photo} transcript={transcript} onTranscript={setTranscript} onBuild={understand} />
      )}
      {step === "understanding" && (
        <Narration title={t("understandingTitle")} steps={[t("buildListen"), t("buildLook"), t("undType"), t("undQuestions")]} everyMs={800} />
      )}
      {step === "questions" && photo && understanding && (
        <InterviewStep photo={photo} understanding={understanding} onSubmit={build} onPriceResearch={setPriceResearch} />
      )}
      {step === "building" && (
        <Narration
          title={t("building")}
          steps={[
            ...(interview ? [t("buildAnswers")] : [t("buildListen"), t("buildLook")]),
            preselected ? `${t("buildWrite")} · ${platformMeta(preselected).name}` : t("buildWrite"),
            t("buildTranslate"),
            t("buildCheck"),
          ]}
        />
      )}
      {step === "failed" && (
        <FailedStep
          failure={failure}
          onRetry={() => build(interview)}
          onEdit={() => setStep("speak")}
          onDemo={() => show(demoListing(), "backup")}
        />
      )}
      {step === "review" && draft && original && photo && (
        <ReviewStep
          photo={photo}
          draft={draft}
          original={original}
          source={source}
          productType={interview?.productType ?? understanding?.productType}
          onPriceResearch={setPriceResearch}
          onChange={setDraft}
          onTranslated={(field, l, text) =>
            setDraft((d) => d && { ...d, attributes: d.attributes.map((a) => (a.key === field ? { ...a, [l]: text } : a)) })
          }
          onEdit={() => setStep("edit")}
          onApprove={approve}
        />
      )}
      {step === "edit" && draft && photo && (
        <ListingEditor
          draft={draft}
          photo={photo.thumb}
          profile={profile}
          heading={t("editDetails")}
          productType={interview?.productType ?? understanding?.productType}
          priceResearch={priceResearch}
          onPriceResearch={setPriceResearch}
          onSave={(next, newPhoto, staleLang) => {
            setDraft(next);
            if (newPhoto) setPhoto({ upload: newPhoto, thumb: newPhoto });
            if (!staleLang) setStep("review");
          }}
        />
      )}
      {step === "where" && draft && (
        <WhereStep draft={draft} selected={selected} onSelected={setSelected} onPost={post} />
      )}
      {step === "posting" && listingId && (
        <PostingStep
          platforms={selected}
          connecting={connecting}
          onDone={() => {
            publishTo(listingId, selected);
            const guided = selected.find((p) => platformMeta(p).mode === "guided");
            router.replace(guided ? `/item/${listingId}/post/${guided}` : `/item/${listingId}`);
          }}
        />
      )}
      </div>
      </div>
    </Screen>
  );
}

const RAIL: { label: "railPhoto" | "railDescribe" | "railQuestions" | "railListing" | "railPublish"; steps: Step[] }[] = [
  { label: "railPhoto", steps: ["photo"] },
  { label: "railDescribe", steps: ["speak"] },
  { label: "railQuestions", steps: ["understanding", "questions"] },
  { label: "railListing", steps: ["building", "failed", "review", "edit"] },
  { label: "railPublish", steps: ["where", "posting"] },
];

/** The deck's numbered steps, as a rail: where the owner is in the five. */
function StepRail({ step }: { step: Step }) {
  const t = useT();
  const at = RAIL.findIndex((r) => r.steps.includes(step));
  return (
    <ol className="mt-3 grid grid-cols-5 gap-1.5 lg:mt-2 lg:gap-4" aria-label={t("railLabel", { n: at + 1, total: RAIL.length })}>
      {RAIL.map((r, i) => (
        <li
          key={r.label}
          aria-current={i === at ? "step" : undefined}
          className={`border-t-[3px] pt-1.5 ${i <= at ? "border-accent" : "border-line"}`}
        >
          <span className={`text-[17px] font-extrabold tracking-tight leading-none lg:text-[22px] ${i <= at ? "text-deep" : "text-muted/60"}`}>{i + 1}</span>
          <span className={`mt-0.5 block truncate text-[11px] lg:text-[13px] ${i === at ? "font-semibold text-deep" : "text-muted"}`}>{t(r.label)}</span>
        </li>
      ))}
    </ol>
  );
}

function SellingOn({ platform }: { platform: PlatformId }) {
  const t = useT();
  return <>{t("sellingOn", { platform: platformMeta(platform).name })}</>;
}

function StepTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mt-4">
      <h1 className="text-[30px] font-bold tracking-tight leading-tight text-deep">{title}</h1>
      {sub && <p className="mt-1.5 text-[16px] leading-relaxed text-muted">{sub}</p>}
    </div>
  );
}

function PhotoStep({
  photo,
  onPhoto,
  onNext,
}: {
  photo: PreparedPhoto | null;
  onPhoto: (p: PreparedPhoto) => void;
  onNext: () => void;
}) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [unreadable, setUnreadable] = useState(false);

  return (
    <section className="rise flex flex-1 flex-col">
      <StepTitle title={t("photoTitle")} sub={t("photoSub")} />
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setBusy(true);
          setUnreadable(false);
          try {
            onPhoto(await preparePhoto(file));
          } catch {
            setUnreadable(true);
          } finally {
            setBusy(false);
          }
        }}
      />
      {unreadable && (
        <p role="alert" className="mt-3 text-[15px] font-semibold text-accent-ink">
          {t("photoUnreadable")}
        </p>
      )}

      {photo ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
          <img src={photo.thumb} alt="" className="rise mt-5 aspect-square w-full rounded-3xl object-cover" />
          <div className="mt-auto flex gap-3 pt-6">
            <button type="button" className={`${btn.ghost} flex-1`} onClick={() => input.current?.click()}>
              <Icon name="camera" size={20} />
              {t("retake")}
            </button>
            <button type="button" className={`${btn.primary} flex-[2]`} onClick={onNext}>
              {t("usePhoto")}
            </button>
          </div>
        </>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          className="mt-6 flex aspect-square w-full flex-col items-center justify-center gap-4 rounded-3xl border-2 border-dashed border-teal/40 bg-card text-deep transition active:scale-[0.99]"
        >
          <span className="grid size-24 place-items-center rounded-full bg-deep text-cream">
            <Icon name="camera" size={44} />
          </span>
          <span className="text-[24px] font-bold tracking-tight">{busy ? "…" : t("takePhoto")}</span>
        </button>
      )}
    </section>
  );
}

function SpeakStep({
  photo,
  transcript,
  onTranscript,
  onBuild,
}: {
  photo: PreparedPhoto;
  transcript: string;
  onTranscript: (text: string) => void;
  onBuild: () => void;
}) {
  const t = useT();
  // Listen in the language on screen: whoever flipped to English will speak English.
  const lang = useLang();
  const supported = useSpeechSupported();
  const { listening, start, stop } = useDictation(lang, (text) => onTranscript(text));

  return (
    <section className="rise flex flex-1 flex-col">
      {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
      <img src={photo.thumb} alt="" className="mt-4 aspect-[4/3] w-full rounded-3xl object-cover lg:hidden" />

      <h1 className="mt-5 text-[28px] font-bold tracking-tight leading-tight text-deep">{t("speakTitle")}</h1>
      <p className="mt-1 text-[16px] leading-relaxed text-muted">{t("speakSub")}</p>

      {/* The description box: typed or dictated, the AI writes the copy from these words. */}
      <div
        className={`mt-4 rounded-3xl border-2 bg-card p-4 transition focus-within:border-teal ${listening ? "border-accent" : "border-line"}`}
      >
        <label htmlFor="description" className="flex items-baseline justify-between gap-2">
          <span className="text-[15px] font-bold text-ink">{t("describeLabel")}</span>
          <span className="text-right text-[12px] text-muted">{t("describeHint")}</span>
        </label>
        <textarea
          id="description"
          value={transcript}
          onChange={(e) => onTranscript(e.target.value)}
          placeholder={t("describePlaceholder")}
          rows={6}
          className="mt-2 w-full resize-none bg-transparent text-[17px] leading-relaxed text-ink outline-none placeholder:text-muted/70"
        />
        {supported ? (
          <div className="mt-2 flex items-center justify-end gap-3">
            {listening && <span className="text-[14px] font-semibold text-accent-ink">{t("listening")}</span>}
            <button
              type="button"
              aria-pressed={listening}
              onClick={() => (listening ? stop() : start(transcript))}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-[15px] font-bold text-white transition active:scale-95 ${listening ? "listening bg-accent" : "bg-deep"}`}
            >
              <Icon name={listening ? "stop" : "mic"} size={20} />
              {listening ? t("stop") : t("dictate")}
            </button>
          </div>
        ) : (
          <p className="mt-2 text-[13px] leading-relaxed text-muted">{t("noSpeech")}</p>
        )}
      </div>

      <div className="sticky bottom-0 -mx-4 mt-auto bg-gradient-to-t from-cream via-cream to-cream/0 px-4 pb-2 pt-6">
        <button
          type="button"
          className={btn.accent}
          disabled={transcript.trim().length < 3 || listening}
          onClick={onBuild}
        >
          <Icon name="checkCircle" size={22} />
          {t("continue")}
        </button>
      </div>
    </section>
  );
}

function FailedStep({
  failure,
  onRetry,
  onEdit,
  onDemo,
}: {
  failure: unknown;
  onRetry: () => void;
  onEdit: () => void;
  onDemo: () => void;
}) {
  const t = useT();
  const lang = useLang();
  return (
    <section className="rise flex flex-1 flex-col justify-center gap-4 py-10">
      <span className="grid size-16 place-items-center rounded-2xl bg-peach text-accent-ink">
        <Icon name="close" size={30} />
      </span>
      <h1 className="text-[28px] font-bold tracking-tight leading-tight text-deep">{t("failTitle")}</h1>
      <p className="text-[17px] leading-relaxed text-ink">{errorReason(failure, lang)}</p>
      <p className="text-[15px] text-muted">{t("failSub")}</p>
      <div className="mt-4 flex flex-col gap-3">
        <button type="button" className={btn.primary} onClick={onRetry}>
          {t("retry")}
        </button>
        <button type="button" className={`${btn.ghost} w-full`} onClick={onEdit}>
          <Icon name="edit" size={18} />
          {t("editDescription")}
        </button>
        <button type="button" className={`${btn.quiet} justify-center py-2`} onClick={onDemo}>
          {t("useDemoExample")}
        </button>
      </div>
    </section>
  );
}

/**
 * Narrates what the AI is doing while a request runs. The steps are paced by
 * a timer, not by real progress: each call is a single request, and this is
 * the story of what happens inside it.
 */
function Narration({ title, steps, everyMs = 1100 }: { title: string; steps: string[]; everyMs?: number }) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setCurrent((c) => Math.min(c + 1, steps.length - 1)), everyMs);
    return () => clearInterval(timer);
  }, [steps.length, everyMs]);

  return (
    <section className="rise flex flex-1 flex-col justify-center gap-6 py-10">
      <h1 className="text-[30px] font-bold tracking-tight text-deep">{title}</h1>
      <ol className="flex flex-col gap-4">
        {steps.map((label, i) => (
          <li
            key={label}
            className={`flex items-center gap-3 text-[18px] transition-opacity ${i > current ? "opacity-30" : "opacity-100"}`}
          >
            <span
              className={`grid size-8 shrink-0 place-items-center rounded-full ${i < current ? "bg-teal text-white" : i === current ? "border-2 border-teal" : "border-2 border-line"}`}
            >
              {i < current ? (
                <Icon name="check" size={16} strokeWidth={3} />
              ) : i === current ? (
                <span className="size-2.5 animate-ping rounded-full bg-teal" />
              ) : null}
            </span>
            <span className={i === current ? "font-semibold text-deep" : "text-ink"}>{label}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function ReviewStep({
  photo,
  draft,
  original,
  source,
  productType,
  onPriceResearch,
  onChange,
  onTranslated,
  onEdit,
  onApprove,
}: {
  photo: PreparedPhoto;
  draft: ListingDraft;
  original: ListingDraft;
  source: "ai" | "backup";
  productType?: string;
  onPriceResearch: (research: PriceResearch) => void;
  onChange: (d: ListingDraft) => void;
  onTranslated: (field: string, lang: "es" | "en", text: string) => void;
  onEdit: () => void;
  onApprove: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const demoMode = useAppState((s) => s.demo.demoMode);
  const facts = productType ? completeness(draft, productType) : null;
  const price = formatPrice(draft, lang);
  const question = draft.missing[0];
  // Only a missing price blocks posting; other questions can be skipped.
  const blocked = draft.missing.some((m) => m.field === "price");
  const tags = lang === "es" ? draft.tags_es : draft.tags_en;

  return (
    <section className="rise flex flex-1 flex-col">
      <StepTitle title={t("reviewTitle")} sub={t("reviewSub")} />

      <Card flush className="relative mt-5">
        {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
        <img src={photo.thumb} alt="" className="aspect-[4/3] w-full object-cover lg:hidden" />
        <button
          type="button"
          onClick={onEdit}
          className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-card/95 px-3 py-2 text-[14px] font-semibold text-deep shadow-sm hover:bg-card lg:hidden"
        >
          <Icon name="edit" size={16} />
          {t("edit")}
        </button>
        <div className="p-4">
          <h2 className="text-[23px] font-bold tracking-tight leading-snug text-deep">{draft.title[lang]}</h2>
          <p className={`mt-1 text-[20px] font-bold ${price ? "text-ink" : "text-accent-ink"}`}>
            {price ?? `${t("price")}: ${t("priceMissing")}`}
          </p>
          <p className="mt-3 whitespace-pre-line text-[16px] leading-relaxed text-ink">{draft.description[lang]}</p>
        </div>
      </Card>

      {question && (
        <QuestionCard
          key={question.field}
          draft={draft}
          total={original.missing.length}
          productType={productType}
          onPriceResearch={onPriceResearch}
          onChange={onChange}
          onTranslated={onTranslated}
        />
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <ListenButton text={readbackFor(draft, original, lang, price)} lang={lang} label={t("readback")} />
        <button type="button" className={btn.ghost} onClick={onEdit}>
          <Icon name="edit" size={18} />
          {t("editDetails")}
        </button>
      </div>

      <Card className="mt-4">
        {facts && (
          <div className="mb-4 rounded-2xl bg-cream px-3 py-2.5">
            <p className="flex items-center gap-2 text-[14px] font-bold text-deep">
              <Icon name={facts.filled === facts.total ? "checkCircle" : "sparkles"} size={17} className="shrink-0 text-teal" />
              {t("keyFacts", { type: lowerFirst(facts.type.label[lang]), n: facts.filled, total: facts.total })}
            </p>
            {facts.filled < facts.total && (
              <p className="mt-0.5 pl-[25px] text-[13px] text-muted">
                {t("keyFactsMissing", {
                  list: [...facts.missing.map((m) => lowerFirst(m[lang])), ...(facts.priced ? [] : [lowerFirst(t("price"))])].join(", "),
                })}
              </p>
            )}
          </div>
        )}
        <h3 className="font-sans text-[13px] font-bold uppercase tracking-wide text-muted">{t("details")}</h3>
        <ul className="mt-2 flex flex-col gap-1.5">
          {draft.attributes.map((a) => (
            <li key={a.key} className="flex items-start gap-2 text-[15px] text-ink">
              <Icon name="check" size={16} strokeWidth={2.5} className="mt-0.5 shrink-0 text-teal" />
              {a[lang]}
            </li>
          ))}
        </ul>
        <h3 className="font-sans mt-4 text-[13px] font-bold uppercase tracking-wide text-muted">{t("tags")}</h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span key={tag} className="rounded-full bg-cream px-2.5 py-1 text-[13px] text-ink">
              {tag}
            </span>
          ))}
        </div>
      </Card>

      {source === "backup" && !demoMode && (
        <p className="mt-3 rounded-2xl bg-peach/70 px-3 py-2 text-center text-[13px] font-semibold text-accent-ink">
          {t("usedBackup")}
        </p>
      )}

      <div className="sticky bottom-0 -mx-4 mt-auto bg-gradient-to-t from-cream via-cream to-cream/0 px-4 pb-2 pt-6">
        <button type="button" className={btn.primary} disabled={blocked} onClick={onApprove}>
          <Icon name="check" size={22} strokeWidth={2.5} />
          {blocked ? t("fixFirst") : t("looksGood")}
        </button>
      </div>
    </section>
  );
}

/** The guardrail, on screen: the AI asks instead of guessing. */
function QuestionCard({
  draft,
  total,
  productType,
  onPriceResearch,
  onChange,
  onTranslated,
}: {
  draft: ListingDraft;
  total: number;
  productType?: string;
  onPriceResearch: (research: PriceResearch) => void;
  onChange: (d: ListingDraft) => void;
  /** A typed answer goes in as typed; its other-language version arrives a moment later. */
  onTranslated: (field: string, lang: "es" | "en", text: string) => void;
}) {
  const t = useT();
  const lang = useLang();
  const profile = useAppState((s) => s.profile);
  const question = draft.missing[0];
  const { text: answer, setText: setAnswer, currency, setCurrency, applySuggestion, fx, undo } = usePriceEntry(profile);
  const [invalid, setInvalid] = useState(false);
  const supported = useSpeechSupported();
  const isPrice = question.field === "price";

  const submit = (text: string) => {
    const next = applyAnswer(draft, question.field, text, profile, isPrice ? currency : undefined);
    if (!next) {
      setInvalid(true);
      return;
    }
    onChange(next);
    // The answer is in the language it was typed in; fill in the other one so
    // flipping ES/EN doesn't show it untranslated. If this fails, both keep the typed text.
    if (!isPrice) {
      const field = question.field;
      const other = lang === "es" ? "en" : "es";
      void translateFields(lang, [{ key: "answer", text: text.trim() }])
        .then((done) => done.answer && onTranslated(field, other, done.answer))
        .catch(() => {});
    }
  };

  const { listening, start, stop } = useDictation(lang, (text) => {
    setAnswer(text);
    setInvalid(false);
  });

  return (
    <div className="rise mt-4 rounded-3xl border-2 border-accent/50 bg-peach/60 p-4">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-bold uppercase tracking-wide text-accent-ink">{t("missingTitle")}</p>
        {total > 1 && (
          <span className="text-[12px] font-semibold text-muted">
            {t("questionOf", { n: total - draft.missing.length + 1, total })}
          </span>
        )}
      </div>
      <p className="mt-1 text-[22px] font-bold tracking-tight leading-snug text-deep">{question.question[lang]}</p>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[13px] text-muted">
          <Icon name="shield" size={14} />
          {t("missingWhy")}
        </p>
        {question.field === "price" && <AskLink question={t("helpQ_price1")} />}
      </div>

      <div className="mt-4 flex items-center gap-3">
        {supported && (
          <MicButton
            size={60}
            listening={listening}
            label={t("answerVoice")}
            onClick={() => {
              if (listening) {
                stop();
              } else {
                setAnswer("");
                start();
              }
            }}
          />
        )}
        <input
          value={answer}
          onChange={(e) => {
            setAnswer(e.target.value);
            setInvalid(false);
          }}
          placeholder={question.field === "price" ? `${lang === "es" ? "Ej.:" : "e.g."} 4500` : t("answerType")}
          inputMode={question.field === "price" ? "decimal" : "text"}
          className={`min-w-0 flex-1 rounded-2xl border bg-card px-4 py-3.5 text-[18px] outline-none focus:border-teal ${invalid ? "border-accent" : "border-line"}`}
        />
      </div>
      {isPrice && (
        <>
          <div className="mt-3">
            <CurrencyChips currency={currency} onChange={(code) => void setCurrency(code)} profile={profile} />
            {fx && <FxNote result={fx} onUndo={fx.kind === "converted" ? undo : undefined} />}
          </div>
          <div className="mt-3">
            <PriceResearchPanel
              query={queryFromDraft(draft, productType, profile?.language ?? lang, currency)}
              profile={profile}
              onResult={onPriceResearch}
              onUse={(amount, code) => {
                applySuggestion(amount, code);
                setInvalid(false);
              }}
            />
          </div>
        </>
      )}
      <div className="mt-3 flex gap-2">
        {question.field !== "price" && (
          <button
            type="button"
            className={`${btn.ghost} flex-1`}
            onClick={() => onChange({ ...draft, missing: draft.missing.filter((m) => m.field !== question.field) })}
          >
            {t("skip")}
          </button>
        )}
        <button
          type="button"
          className={`${btn.primary} flex-[2]`}
          disabled={!answer.trim() || listening}
          onClick={() => submit(answer)}
        >
          {t("save")}
        </button>
      </div>
    </div>
  );
}

function WhereStep({
  draft,
  selected,
  onSelected,
  onPost,
}: {
  draft: ListingDraft;
  selected: PlatformId[];
  onSelected: (ids: PlatformId[]) => void;
  onPost: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const [open, setOpen] = useState<PlatformId | null>(null);
  const toggle = (id: PlatformId) =>
    onSelected(selected.includes(id) ? selected.filter((p) => p !== id) : [...selected, id]);

  return (
    <section className="rise flex flex-1 flex-col">
      <StepTitle title={t("whereTitle")} sub={t("whereSub")} />
      <div className="mt-5 flex flex-col gap-2.5">
        {PLATFORMS.map((p) => {
          const on = selected.includes(p.id);
          return (
            <div key={p.id} className={`rounded-2xl border-2 bg-card p-3 transition ${on ? "border-teal" : "border-line"}`}>
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => toggle(p.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-pressed={on}>
                  <span
                    className={`grid size-7 shrink-0 place-items-center rounded-lg border-2 ${on ? "border-teal bg-teal text-white" : "border-line"}`}
                  >
                    {on && <Icon name="check" size={16} strokeWidth={3} />}
                  </span>
                  <PlatformMark id={p.id} size={36} />
                  <span className="min-w-0">
                    <span className="block text-[16px] font-bold text-ink">{p.name}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-muted">
                      <ChannelStatus id={p.id} />
                      {p.blurb[lang]}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(open === p.id ? null : p.id)}
                  className="shrink-0 rounded-full px-2 py-1 text-[13px] font-bold text-teal"
                >
                  {open === p.id ? t("hidePreview") : t("preview")}
                </button>
              </div>
              {open === p.id && <VariantPreview id={p.id} draft={draft} />}
            </div>
          );
        })}
      </div>

      <div className="sticky bottom-0 -mx-4 mt-auto bg-gradient-to-t from-cream via-cream to-cream/0 px-4 pb-2 pt-6">
        <button type="button" className={btn.accent} disabled={selected.length === 0} onClick={onPost}>
          {selected.length === 1 ? t("publish1") : t("publishN", { n: selected.length })}
        </button>
      </div>
    </section>
  );
}

function PostingStep({
  platforms,
  connecting,
  onDone,
}: {
  platforms: PlatformId[];
  /** Stores being set up as part of this post (simulated connection). */
  connecting: PlatformId[];
  onDone: () => void;
}) {
  const t = useT();
  const [done, setDone] = useState(0);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (done >= platforms.length) {
      const timer = setTimeout(() => onDoneRef.current(), 700);
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(() => setDone((d) => d + 1), connecting.includes(platforms[done]) ? 1300 : 750);
    return () => clearTimeout(timer);
  }, [done, platforms, connecting]);

  return (
    <section className="rise flex flex-1 flex-col justify-center gap-6 py-10">
      <h1 className="text-[30px] font-bold tracking-tight text-deep">{t("posting")}</h1>
      <ul className="flex flex-col gap-3">
        {platforms.map((id, i) => {
          const meta = platformMeta(id);
          const finished = i < done;
          return (
            <li key={id} className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3">
              <PlatformMark id={id} size={40} />
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-bold text-ink">{meta.name}</span>
                {!finished && i === done && connecting.includes(id) && (
                  <span className="block text-[13px] text-muted">{t("connectingStore", { platform: meta.name })}</span>
                )}
              </span>
              {finished ? (
                <span className="inline-flex items-center gap-1 text-[14px] font-bold text-ok">
                  <Icon name="checkCircle" size={20} />
                  {meta.mode === "connected" ? t("posted") : t("status_guided")}
                </span>
              ) : (
                <span className="size-5 animate-spin rounded-full border-2 border-teal border-t-transparent" />
              )}
            </li>
          );
        })}
      </ul>
      <p className="text-center text-[13px] text-muted">{t("demoNote")}</p>
    </section>
  );
}
