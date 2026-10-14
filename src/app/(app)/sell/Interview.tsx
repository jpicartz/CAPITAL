"use client";

import { useEffect, useState } from "react";

import { Icon } from "@/components/Icon";
import { FxNote } from "@/components/FxNote";
import { CurrencyChips, usePriceEntry } from "@/components/PriceInput";
import { PriceResearchPanel } from "@/components/PriceResearch";
import { btn } from "@/components/ui";
import { researchPrice } from "@/lib/ai";
import { translate, useLang, useT } from "@/lib/i18n";
import type { PreparedPhoto } from "@/lib/image";
import type { PriceQuery, PriceResearch } from "@/lib/pricing";
import {
  PRODUCT_TYPES,
  defaultQuestions,
  productType,
  type Bi,
  type Interview,
  type InterviewQuestion,
  type Understanding,
} from "@/lib/productTypes";
import { useDictation, useSpeechSupported } from "@/lib/speech";
import { useAppState } from "@/lib/store";

/*
  The questions step: after the first look, before anything is written.

  The AI has said what kind of product this is and what the owner already
  told it; here the owner fills the gaps a buyer would ask about, mostly by
  tapping. Nothing is required: an unanswered question is simply left out of
  the listing, never guessed.
*/

const chip = (on: boolean) =>
  `rounded-full border px-4 py-2.5 text-[15px] font-semibold transition active:scale-[0.97] ${on ? "border-deep bg-deep text-white" : "border-line bg-card text-ink"}`;

const field =
  "min-w-0 rounded-2xl border border-line bg-card px-4 py-3 text-[17px] text-ink outline-none transition focus:border-teal placeholder:text-muted/70";

export function InterviewStep({
  photo,
  understanding,
  onSubmit,
  onPriceResearch,
}: {
  photo: PreparedPhoto;
  understanding: Understanding;
  onSubmit: (interview: Interview) => void;
  onPriceResearch?: (research: PriceResearch) => void;
}) {
  const t = useT();
  const lang = useLang();
  const profile = useAppState((s) => s.profile);
  const [typeId, setTypeId] = useState(understanding.productType);
  const [picking, setPicking] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  // A tapped answer is known in both languages; kept so offline mode can show either.
  const [both, setBoth] = useState<Record<string, Bi | undefined>>({});
  const price = usePriceEntry(profile);
  const [priceInvalid, setPriceInvalid] = useState(false);

  // The AI's questions belong to the type it chose; another type gets its own standard ones.
  const questions =
    typeId === understanding.productType
      ? understanding.questions
      : defaultQuestions(typeId, understanding.known.map((k) => k.field));
  const asksPrice = !understanding.priceKnown;
  const answered = questions.filter((q) => answers[q.field]?.trim()).length + (asksPrice && price.parsed ? 1 : 0);
  const total = questions.length + (asksPrice ? 1 : 0);

  // What to look up prices for: what was already said, plus the answers that
  // move a price (the type's required facts: material, size, condition...).
  // Lesser details stay out, so the search started below is still the one used.
  const ownerLang = profile?.language ?? lang;
  const priceQuery: PriceQuery = {
    name: understanding.itemName[ownerLang],
    typeId,
    facts: [
      ...understanding.known.filter((k) => k.field !== "quantity").map((k) => k[ownerLang]),
      ...questions.filter((q) => q.required && answers[q.field]?.trim()).map((q) => `${q.label[ownerLang]}: ${answers[q.field].trim()}`),
    ],
    currency: price.currency,
  };

  // Start looking while the owner answers: a search takes about 15 seconds,
  // and by the time they reach the price it is usually done.
  useEffect(() => {
    if (!understanding.priceKnown) void researchPrice(priceQuery, profile).catch(() => {});
    // Once, for the item as first understood.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = () => {
    if (asksPrice && price.text.trim() && !price.parsed) {
      setPriceInvalid(true);
      return;
    }
    onSubmit({
      productType: typeId,
      known: understanding.known.map((k) => ({ field: k.field, fact: k[profile?.language ?? lang] })),
      answers: questions
        .filter((q) => answers[q.field]?.trim())
        .map((q) => ({ field: q.field, label: q.label.en, answer: answers[q.field].trim(), both: both[q.field] })),
      skipped: questions.filter((q) => !answers[q.field]?.trim()).map((q) => q.field),
      price: asksPrice ? (price.parsed ?? undefined) : undefined,
    });
  };

  return (
    <section className="rise flex flex-1 flex-col">
      <div className="mt-4 flex items-start gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
        <img src={photo.thumb} alt="" className="size-16 shrink-0 rounded-2xl object-cover lg:hidden" />
        <div className="min-w-0">
          <h1 className="text-[26px] font-bold leading-tight tracking-tight text-deep">{t("qTitle")}</h1>
          <p className="mt-1 text-[15px] leading-relaxed text-muted">{total > 0 ? t("qSub") : t("qNothing")}</p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-line bg-card p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <Icon name="sparkles" size={20} className="shrink-0 text-teal" />
            <p className="min-w-0">
              <span className="block text-[12px] font-bold uppercase tracking-wide text-muted">{t("qDetected")}</span>
              <span className="block text-[17px] font-bold leading-tight text-deep">{productType(typeId).label[lang]}</span>
            </p>
          </div>
          <button type="button" className="shrink-0 px-1 text-[14px] font-semibold text-teal" onClick={() => setPicking((v) => !v)} aria-expanded={picking}>
            {picking ? t("close") : t("change")}
          </button>
        </div>
        {picking && (
          <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label={t("qPickType")}>
            {PRODUCT_TYPES.map((type) => (
              <button
                key={type.id}
                type="button"
                role="radio"
                aria-checked={type.id === typeId}
                className={chip(type.id === typeId)}
                onClick={() => {
                  setTypeId(type.id);
                  setAnswers({});
                  setPicking(false);
                }}
              >
                {type.label[lang]}
              </button>
            ))}
          </div>
        )}
        {understanding.known.length > 0 && (
          <>
            <p className="mt-3 text-[12px] font-bold uppercase tracking-wide text-muted">{t("qKnown")}</p>
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {understanding.known.map((k) => (
                <li key={k.field} className="inline-flex items-center gap-1 rounded-full bg-cream px-2.5 py-1 text-[13px] text-ink">
                  <Icon name="check" size={13} strokeWidth={3} className="text-teal" />
                  {k[lang]}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="mt-3 flex flex-col gap-3">
        {questions.map((q) => (
          <QuestionBlock
            key={`${typeId}:${q.field}`}
            question={q}
            done={Boolean(answers[q.field]?.trim())}
            onAnswer={(text, bi) => {
              setAnswers((a) => ({ ...a, [q.field]: text }));
              setBoth((b) => ({ ...b, [q.field]: bi }));
            }}
          />
        ))}

        {asksPrice && (
          <Block label={t("qPriceLabel")} question={t("qPrice")} done={Boolean(price.parsed)}>
            <input
              value={price.text}
              onChange={(e) => {
                price.setText(e.target.value);
                setPriceInvalid(false);
              }}
              inputMode="decimal"
              placeholder={`${lang === "es" ? "Ej.:" : "e.g."} 45`}
              aria-label={t("qPriceLabel")}
              aria-invalid={priceInvalid}
              className={`${field} w-full text-[20px] font-bold ${priceInvalid ? "border-accent" : ""}`}
            />
            {priceInvalid && <p className="mt-1.5 text-[13px] font-semibold text-accent-ink">{t("qPriceInvalid")}</p>}
            <div className="mt-3">
              <CurrencyChips currency={price.currency} onChange={(code) => void price.setCurrency(code)} profile={profile} />
              {price.fx && <FxNote result={price.fx} onUndo={price.fx.kind === "converted" ? price.undo : undefined} />}
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-[13px] text-muted">
              <Icon name="shield" size={14} />
              {t("missingWhy")}
            </p>
            <div className="mt-3">
              <PriceResearchPanel
                query={priceQuery}
                profile={profile}
                onResult={onPriceResearch}
                onUse={(amount, currency) => {
                  price.applySuggestion(amount, currency);
                  setPriceInvalid(false);
                }}
              />
            </div>
          </Block>
        )}
      </div>

      <div className="sticky bottom-0 -mx-4 mt-auto bg-gradient-to-t from-cream via-cream to-cream/0 px-4 pb-2 pt-6">
        <button type="button" className={btn.accent} onClick={submit}>
          <Icon name="checkCircle" size={22} />
          {answered === 0 && total > 0 ? t("qSkipWrite") : t("buildListing")}
        </button>
      </div>
    </section>
  );
}

function Block({
  label,
  question,
  done,
  children,
}: {
  label: string;
  question: string;
  done: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`rounded-3xl border-2 bg-card p-4 transition ${done ? "border-teal/60" : "border-line"}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12px] font-bold uppercase tracking-wide text-muted">{label}</p>
        {done && (
          <span className="grid size-5 place-items-center rounded-full bg-teal text-white">
            <Icon name="check" size={12} strokeWidth={3.5} />
          </span>
        )}
      </div>
      <p className="mt-0.5 text-[19px] font-bold leading-snug tracking-tight text-deep">{question}</p>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function QuestionBlock({
  question,
  done,
  onAnswer,
}: {
  question: InterviewQuestion;
  done: boolean;
  onAnswer: Answer;
}) {
  const lang = useLang();
  return (
    <Block label={question.label[lang]} question={question.question[lang]} done={done}>
      {(question.kind === "choice" || question.kind === "multi") && <Choices question={question} onAnswer={onAnswer} />}
      {question.kind === "yesno" && <YesNo onAnswer={onAnswer} />}
      {question.kind === "number" && <NumberAnswer question={question} onAnswer={onAnswer} />}
      {question.kind === "dimensions" && <Dimensions question={question} onAnswer={onAnswer} />}
      {question.kind === "text" && <TextAnswer onAnswer={onAnswer} />}
    </Block>
  );
}

/** Tap one (or several, for "multi"); "Other" opens a box for anything not listed. */
type Answer = (text: string, both?: Bi) => void;

function Choices({ question, onAnswer }: { question: InterviewQuestion; onAnswer: Answer }) {
  const t = useT();
  const lang = useLang();
  const multi = question.kind === "multi";
  const [picked, setPicked] = useState<number[]>([]);
  const [other, setOther] = useState<string | null>(null);

  const report = (nextPicked: number[], nextOther: string | null) => {
    setPicked(nextPicked);
    setOther(nextOther);
    const typed = nextOther?.trim() ? [nextOther.trim()] : [];
    const say = (l: "es" | "en") => [...nextPicked.map((i) => question.options[i][l]), ...typed].join(", ");
    onAnswer(say(lang), typed.length ? undefined : { es: say("es"), en: say("en") });
  };

  return (
    <>
      <div className="flex flex-wrap gap-2" role={multi ? "group" : "radiogroup"}>
        {question.options.map((option, i) => {
          const on = picked.includes(i);
          return (
            <button
              key={option.en}
              type="button"
              role={multi ? "checkbox" : "radio"}
              aria-checked={on}
              className={chip(on)}
              onClick={() => {
                if (multi) report(on ? picked.filter((p) => p !== i) : [...picked, i], other);
                else report(on ? [] : [i], null);
              }}
            >
              {option[lang]}
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={other !== null}
          className={chip(other !== null)}
          onClick={() => (other === null ? report(multi ? picked : [], "") : report(picked, null))}
        >
          {t("qOther")}
        </button>
      </div>
      {other !== null && (
        <div className="mt-2.5">
          <TextAnswer autoFocus onAnswer={(text) => report(picked, text)} />
        </div>
      )}
    </>
  );
}

function YesNo({ onAnswer }: { onAnswer: Answer }) {
  const t = useT();
  const [value, setValue] = useState<"yes" | "no" | null>(null);
  return (
    <div className="flex gap-2" role="radiogroup">
      {(["yes", "no"] as const).map((v) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          className={`${chip(value === v)} min-w-20`}
          onClick={() => {
            const next = value === v ? null : v;
            setValue(next);
            onAnswer(next ? t(next) : "", next ? { es: translate("es", next), en: translate("en", next) } : undefined);
          }}
        >
          {t(v)}
        </button>
      ))}
    </div>
  );
}

function Units({ units, value, onChange }: { units: string[]; value: string; onChange: (unit: string) => void }) {
  if (units.length === 0) return null;
  return (
    <div className="flex shrink-0 rounded-full border border-line bg-cream p-0.5" role="radiogroup">
      {units.map((unit) => (
        <button
          key={unit}
          type="button"
          role="radio"
          aria-checked={value === unit}
          onClick={() => onChange(unit)}
          className={`rounded-full px-3 py-2 text-[14px] font-bold transition ${value === unit ? "bg-deep text-white" : "text-muted"}`}
        >
          {unit}
        </button>
      ))}
    </div>
  );
}

function NumberAnswer({ question, onAnswer }: { question: InterviewQuestion; onAnswer: Answer }) {
  const lang = useLang();
  const [value, setValue] = useState("");
  const [unit, setUnit] = useState(question.units[0] ?? "");
  const report = (nextValue: string, nextUnit: string) => {
    setValue(nextValue);
    setUnit(nextUnit);
    const text = nextValue.trim() ? `${nextValue.trim()} ${nextUnit}`.trim() : "";
    onAnswer(text, text ? { es: text, en: text } : undefined);
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        value={value}
        onChange={(e) => report(e.target.value, unit)}
        inputMode="decimal"
        placeholder="0"
        aria-label={question.label[lang]}
        className={`${field} w-28 text-center text-[20px] font-bold`}
      />
      <Units units={question.units} value={unit} onChange={(u) => report(value, u)} />
    </div>
  );
}

/** Width × height, with depth optional: "30 × 25 cm" or "30 × 25 × 10 cm". */
function Dimensions({ question, onAnswer }: { question: InterviewQuestion; onAnswer: Answer }) {
  const t = useT();
  const [sides, setSides] = useState(["", "", ""]);
  const [unit, setUnit] = useState(question.units[0] ?? "cm");
  const report = (nextSides: string[], nextUnit: string) => {
    setSides(nextSides);
    setUnit(nextUnit);
    const given = nextSides.map((s) => s.trim()).filter(Boolean);
    const text = given.length ? `${given.join(" × ")} ${nextUnit}` : "";
    onAnswer(text, text ? { es: text, en: text } : undefined);
  };
  const labels = [t("dimW"), t("dimH"), `${t("dimD")} (${t("optional")})`];
  return (
    <div>
      <div className="flex items-end gap-1.5">
        {sides.map((side, i) => (
          <label key={i} className="min-w-0 flex-1">
            <span className="block truncate text-[12px] font-semibold text-muted">{labels[i]}</span>
            <input
              value={side}
              onChange={(e) => report(sides.map((s, j) => (j === i ? e.target.value : s)), unit)}
              inputMode="decimal"
              placeholder="0"
              className={`${field} mt-1 w-full px-2 text-center text-[19px] font-bold`}
            />
          </label>
        ))}
      </div>
      <div className="mt-2.5 flex">
        <Units units={question.units.length ? question.units : ["cm", "in"]} value={unit} onChange={(u) => report(sides, u)} />
      </div>
    </div>
  );
}

/** Typed or dictated, for answers that don't fit a chip. */
function TextAnswer({ onAnswer, autoFocus = false }: { onAnswer: (text: string) => void; autoFocus?: boolean }) {
  const t = useT();
  const lang = useLang();
  const supported = useSpeechSupported();
  const [value, setValue] = useState("");
  const report = (text: string) => {
    setValue(text);
    onAnswer(text);
  };
  const { listening, start, stop } = useDictation(lang, report);

  return (
    <div className="flex items-center gap-2">
      <input
        value={value}
        onChange={(e) => report(e.target.value)}
        placeholder={t("answerType")}
        autoFocus={autoFocus}
        className={`${field} flex-1 ${listening ? "border-accent" : ""}`}
      />
      {supported && (
        <button
          type="button"
          aria-pressed={listening}
          aria-label={t("answerVoice")}
          onClick={() => (listening ? stop() : start(value))}
          className={`grid size-12 shrink-0 place-items-center rounded-full text-white transition active:scale-95 ${listening ? "listening bg-accent" : "bg-deep"}`}
        >
          <Icon name={listening ? "stop" : "mic"} size={20} />
        </button>
      )}
    </div>
  );
}
