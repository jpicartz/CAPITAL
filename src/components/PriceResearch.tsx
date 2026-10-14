"use client";

import { useEffect, useRef, useState } from "react";

import { errorReason, forgetPriceResearch, researchPrice } from "@/lib/ai";
import { lowerFirst, useLang, useT } from "@/lib/i18n";
import { formatMoney } from "@/lib/platforms";
import { MIN_COMPARABLES, comparableTitle, costFloor, priceKey, type PriceComparable, type PriceQuery, type PriceResearch } from "@/lib/pricing";
import type { Profile } from "@/lib/types";

import { Icon } from "./Icon";
import { btn } from "./ui";

/*
  Price research on screen: what similar products are listed for today, a
  suggestion, the links to check them, and the owner's own cost floor.

  It never sets the price. It shows what is out there and a "Use" button; the
  owner decides. The caption says these are asking prices, not sales.
*/

type Phase = { kind: "idle" } | { kind: "loading" } | { kind: "done"; research: PriceResearch } | { kind: "failed"; error: unknown };

export function PriceResearchPanel({
  query,
  profile,
  saved,
  compact = false,
  onUse,
  onResult,
}: {
  query: PriceQuery;
  profile: Profile | null;
  /** Show saved research as one line that opens on tap (the product page, where it is context, not the task). */
  compact?: boolean;
  /** Research already stored for this item; shown straight away when its currency matches. */
  saved?: PriceResearch;
  onUse: (amount: number, currency: string) => void;
  onResult?: (research: PriceResearch) => void;
}) {
  const t = useT();
  const lang = useLang();
  const key = priceKey(query);
  const start: Phase = saved && saved.currency === query.currency ? { kind: "done", research: saved } : { kind: "idle" };
  // An answer belongs to the item and currency it was asked for; change either and it no longer applies.
  const [state, setState] = useState<{ key: string; phase: Phase }>({ key, phase: start });
  const current = state.key === key ? state.phase : start;
  const [expanded, setExpanded] = useState(false);
  const onResultRef = useRef(onResult);
  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  const search = async (fresh = false) => {
    if (fresh) forgetPriceResearch(query);
    setState({ key, phase: { kind: "loading" } });
    try {
      const research = await researchPrice(query, profile);
      setState((s) => (s.key === key ? { key, phase: { kind: "done", research } } : s));
      onResultRef.current?.(research);
    } catch (error) {
      setState((s) => (s.key === key ? { key, phase: { kind: "failed", error } } : s));
    }
  };

  if (current.kind === "idle") {
    return (
      <div>
        <button type="button" className={`${btn.ghost} w-full`} onClick={() => search()}>
          <Icon name="sparkles" size={18} className="text-teal" />
          {t("prResearch")}
        </button>
        <p className="mt-1.5 text-center text-[13px] text-muted">{t("prResearchSub")}</p>
      </div>
    );
  }

  if (current.kind === "loading") return <Searching />;

  if (current.kind === "failed") {
    return (
      <div className="rounded-2xl border border-line bg-cream p-3.5">
        <p className="text-[15px] font-semibold text-ink">{t("prFailed")}</p>
        <p className="mt-0.5 text-[14px] text-muted">{errorReason(current.error, lang)}</p>
        <button type="button" className={`${btn.ghost} mt-3`} onClick={() => search(true)}>
          {t("prRetry")}
        </button>
      </div>
    );
  }

  const { research } = current;
  if (compact && !expanded && research.low != null && research.high != null) {
    const money = (amount: number) => formatMoney(amount, research.currency, lang);
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        aria-expanded={false}
        className="flex w-full items-center gap-3 rounded-2xl border border-line bg-card p-3 text-left transition hover:border-deep/30"
      >
        <Icon name="sparkles" size={20} className="shrink-0 text-teal" />
        <span className="min-w-0 flex-1">
          <span className="block text-[12px] font-bold uppercase tracking-wide text-muted">{t("prCompact")}</span>
          <span className="block text-[15px] font-semibold text-ink">
            {money(research.low)} – {money(research.high)}
            {research.suggested != null && <span className="font-normal text-muted"> · {lowerFirst(t("prSuggested"))} {money(research.suggested)}</span>}
          </span>
        </span>
        <Icon name="chevron" size={18} className="shrink-0 text-muted" />
      </button>
    );
  }

  return <Findings research={research} onUse={onUse} onAgain={() => search(true)} />;
}

function Searching() {
  const t = useT();
  const lines = [t("prSearching1"), t("prSearching2"), t("prSearching3")];
  const [at, setAt] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setAt((i) => Math.min(i + 1, 2)), 4000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-cream p-3.5" role="status">
      <span className="size-5 shrink-0 animate-spin rounded-full border-2 border-teal border-t-transparent" />
      <p className="text-[15px] font-semibold text-deep">{lines[at]}</p>
    </div>
  );
}

function Findings({
  research,
  onUse,
  onAgain,
}: {
  research: PriceResearch;
  onUse: (amount: number, currency: string) => void;
  onAgain: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const { comparables, currency, suggested, low, high } = research;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const [floor, setFloor] = useState<number | null>(null);
  const money = (amount: number) => formatMoney(amount, currency, lang);
  const enough = comparables.length >= MIN_COMPARABLES && suggested != null;

  if (comparables.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-cream p-3.5">
        <p className="text-[15px] text-ink">{t("prNone", { currency })}</p>
        {research.source === "ai" && (
          <button type="button" className={`${btn.ghost} mt-3`} onClick={onAgain}>
            {t("prRetry")}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="rise rounded-2xl border border-line bg-cream p-3.5">
      <p className="text-[12px] font-bold uppercase tracking-wide text-muted">{t("prTitle")}</p>

      {enough ? (
        <div className="mt-2 flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
          <div>
            <p className="text-[13px] text-muted">{t("prSuggested")}</p>
            <p className="text-[30px] font-bold leading-none tracking-tight text-deep">{money(suggested)}</p>
          </div>
          <button type="button" className={btn.primarySm} onClick={() => onUse(suggested, currency)}>
            <Icon name="check" size={17} strokeWidth={2.5} />
            {t("prUse", { price: money(suggested) })}
          </button>
        </div>
      ) : (
        <p className="mt-2 text-[15px] leading-relaxed text-ink">{t("prFew", { currency })}</p>
      )}

      <PriceStrip
        comparables={comparables}
        suggested={enough ? suggested : null}
        floor={floor}
        active={active}
        onActive={setActive}
        money={money}
      />

      {/* What the pressed dot is: the strip's readout, since a phone has no hover. */}
      <p className="mt-1 min-h-[20px] text-[13px] text-ink" aria-live="polite">
        {active != null && comparables[active] ? (
          <>
            <span className="font-bold">{money(comparables[active].price)}</span> · {comparableTitle(comparables[active], lang)}
          </>
        ) : low != null && high != null && low !== high ? (
          <span className="text-muted">{t("prRange", { low: money(low), high: money(high) })}</span>
        ) : null}
      </p>

      <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
        <li className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-teal" />
          {t("prLegendClose")}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-muted/40" />
          {t("prLegendOther")}
        </li>
        {enough && (
          <li className="flex items-center gap-1.5">
            <span className="h-3 w-[3px] rounded-full bg-accent" />
            {t("prSuggested")}
          </li>
        )}
        {floor != null && (
          <li className="flex items-center gap-1.5">
            <span className="h-3 w-[3px] rounded-full bg-deep" />
            {t("prLegendCost")}
          </li>
        )}
      </ul>

      {research.note[lang] && <p className="mt-3 text-[14px] leading-relaxed text-ink">{research.note[lang]}</p>}

      <button
        type="button"
        className="mt-3 inline-flex items-center gap-1 text-[14px] font-semibold text-teal"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <Icon name="chevron" size={16} className={`transition-transform ${open ? "rotate-90" : ""}`} />
        {open ? t("prHideList") : t("prShowList", { n: comparables.length })}
      </button>
      {open && (
        <ul className="mt-2 flex flex-col gap-1.5">
          {comparables.map((c, i) => (
            <li key={`${c.url}-${i}`}>
              <a
                href={c.url}
                target="_blank"
                rel="noopener noreferrer"
                onPointerEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                aria-label={`${t("prOpenListing")}: ${comparableTitle(c, lang)}`}
                className={`flex items-center gap-2.5 rounded-xl border bg-card px-3 py-2.5 transition ${active === i ? "border-teal" : "border-line"}`}
              >
                <span className={`size-2.5 shrink-0 rounded-full ${c.close ? "bg-teal" : "bg-muted/40"}`} />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-[14px] font-semibold leading-snug text-ink">{comparableTitle(c, lang)}</span>
                  <span className="block truncate text-[12px] text-muted">{c.store}</span>
                </span>
                <span className="shrink-0 text-[15px] font-bold tabular-nums text-deep">{money(c.price)}</span>
                <Icon name="external" size={15} className="shrink-0 text-muted" />
              </a>
            </li>
          ))}
        </ul>
      )}

      <CostCheck currency={currency} suggested={enough ? suggested : null} onFloor={setFloor} />

      <p className="mt-3 flex items-start gap-1.5 text-[12px] leading-relaxed text-muted">
        <Icon name="shield" size={14} className="mt-0.5 shrink-0" />
        <span>
          {t("prDisclaimer")}
          {research.source === "backup" &&
            ` ${t("prSaved", { date: new Date(research.searchedAt).toLocaleDateString(lang === "es" ? "es-UY" : "en-US", { day: "numeric", month: "long", year: "numeric" }) })}`}
        </span>
      </p>
    </div>
  );
}

const W = 320;
const H = 78;
const BASE = 50;
const PAD = 14;

/**
 * Every comparable as a dot on one price axis. One hue: teal for the closest
 * matches, gray for the looser ones, so the cluster that matters stands out.
 * The suggestion and the cost floor are ticks, each named in the legend.
 */
function PriceStrip({
  comparables,
  suggested,
  floor,
  active,
  onActive,
  money,
}: {
  comparables: PriceComparable[];
  suggested: number | null;
  floor: number | null;
  active: number | null;
  onActive: (index: number | null) => void;
  money: (amount: number) => string;
}) {
  const lang = useLang();
  const values = [...comparables.map((c) => c.price), ...(suggested != null ? [suggested] : []), ...(floor != null ? [floor] : [])];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || max || 1;
  const x = (value: number) => PAD + ((value - min) / span) * (W - PAD * 2);

  // Same-price dots stack upward instead of hiding each other.
  const placed: { cx: number; level: number }[] = [];
  const dots = comparables
    .map((c, index) => ({ c, index, cx: x(c.price) }))
    .sort((a, b) => a.cx - b.cx)
    .map((d) => {
      let level = 0;
      while (placed.some((p) => p.level === level && Math.abs(p.cx - d.cx) < 11)) level++;
      placed.push({ cx: d.cx, level });
      return { ...d, cy: BASE - 7 - level * 11 };
    });

  const tick = (value: number, color: string) => (
    <line x1={x(value)} x2={x(value)} y1={8} y2={BASE} stroke={color} strokeWidth={3} strokeLinecap="round" />
  );

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 w-full" role="img" aria-label={`${money(min)} – ${money(max)}`}>
      <line x1={PAD} x2={W - PAD} y1={BASE} y2={BASE} stroke="var(--sand)" strokeWidth={1} />
      {floor != null && tick(floor, "var(--deep)")}
      {suggested != null && tick(suggested, "var(--accent)")}
      {dots.map(({ c, index, cx, cy }) => (
        <g key={index}>
          <circle
            cx={cx}
            cy={cy}
            r={active === index ? 6.5 : 5}
            fill={c.close ? "var(--teal)" : "var(--muted)"}
            fillOpacity={c.close ? 1 : 0.4}
            stroke="var(--cream)"
            strokeWidth={2}
          />
          {/* The dot is small; the target is not. */}
          <circle
            cx={cx}
            cy={cy}
            r={13}
            fill="transparent"
            tabIndex={0}
            role="button"
            aria-label={`${money(c.price)}, ${comparableTitle(c, lang)}`}
            className="cursor-pointer outline-none"
            onPointerEnter={() => onActive(index)}
            onPointerDown={() => onActive(index)}
            onFocus={() => onActive(index)}
            onBlur={() => onActive(null)}
          />
        </g>
      ))}
      <text x={PAD} y={H - 8} className="fill-muted text-[11px] [font-variant-numeric:tabular-nums]">
        {money(min)}
      </text>
      <text x={W - PAD} y={H - 8} textAnchor="end" className="fill-muted text-[11px] [font-variant-numeric:tabular-nums]">
        {money(max)}
      </text>
    </svg>
  );
}

const numberField =
  "mt-1 w-full rounded-xl border border-line bg-card px-3 py-2.5 text-[16px] font-semibold text-ink outline-none transition focus:border-teal";

/** Materials + time + the store's cut: the price below which a sale loses money. */
function CostCheck({ currency, suggested, onFloor }: { currency: string; suggested: number | null; onFloor: (floor: number | null) => void }) {
  const t = useT();
  const lang = useLang();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState({ materials: "", hours: "", hourlyRate: "", feePercent: "" });
  const num = (text: string) => Number(text.replace(",", ".")) || 0;
  const floor = costFloor({
    materials: num(values.materials),
    hours: num(values.hours),
    hourlyRate: num(values.hourlyRate),
    feePercent: num(values.feePercent),
  });

  const set = (name: keyof typeof values, text: string) => {
    const next = { ...values, [name]: text };
    setValues(next);
    onFloor(
      costFloor({
        materials: num(next.materials),
        hours: num(next.hours),
        hourlyRate: num(next.hourlyRate),
        feePercent: num(next.feePercent),
      }),
    );
  };

  const fields: [keyof typeof values, string, string][] = [
    ["materials", t("prMaterials"), currency],
    ["hours", t("prHours"), "h"],
    ["hourlyRate", t("prRate"), currency],
    ["feePercent", t("prFee"), "%"],
  ];

  return (
    <div className="mt-3 border-t border-line pt-3">
      <button type="button" className="inline-flex items-center gap-1 text-[14px] font-semibold text-teal" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <Icon name="chevron" size={16} className={`transition-transform ${open ? "rotate-90" : ""}`} />
        {t("prCostTitle")}
      </button>
      {open && (
        <>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {fields.map(([name, label, unit]) => (
              <label key={name} className="min-w-0">
                <span className="block truncate text-[12px] font-semibold text-muted">
                  {label} <span className="font-normal">({unit})</span>
                </span>
                <input value={values[name]} onChange={(e) => set(name, e.target.value)} inputMode="decimal" placeholder="0" className={numberField} />
              </label>
            ))}
          </div>
          {floor != null && (
            <div className="mt-3 rounded-xl bg-card px-3 py-2.5">
              <p className="text-[13px] text-muted">{t("prFloor")}</p>
              <p className="text-[20px] font-bold tracking-tight text-deep">{formatMoney(Math.ceil(floor), currency, lang)}</p>
              {suggested != null && (
                <p className={`mt-0.5 text-[13px] font-semibold ${suggested >= floor ? "text-ok" : "text-accent-ink"}`}>
                  {suggested >= floor ? t("prFloorOk") : t("prFloorLow")}
                </p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
