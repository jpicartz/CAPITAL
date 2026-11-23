"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import type { DayStat, StoreStat } from "@/lib/analytics";
import { useLang, useT, type T } from "@/lib/i18n";
import { platformMeta } from "@/lib/platforms";
import type { Lang } from "@/lib/types";

import { Icon } from "./Icon";
import { PlatformMark } from "./ui";

/*
  The charts on Resultados. Hand-drawn SVG and plain HTML, no chart library:
  there are two of them.

  One hue throughout (teal), because each chart shows a single series: color
  never has to tell things apart here. Names and numbers stay in text colors;
  the store marks carry identity. Every value a pointer can reach is also in
  a table for screen readers.
*/

const plural = (t: T, n: number, one: "anVisit1" | "anSale1", many: "anVisits" | "anSales") =>
  n === 1 ? t(one) : t(many, { n: n.toLocaleString() });

export const visitsText = (t: T, n: number) => plural(t, n, "anVisit1", "anVisits");
export const salesText = (t: T, n: number) => plural(t, n, "anSale1", "anSales");

const dayLabel = (day: number, lang: Lang, long = false) =>
  new Date(day).toLocaleDateString(lang === "es" ? "es-UY" : "en-US", long ? { weekday: "short", day: "numeric", month: "short" } : { day: "numeric", month: "short" });

function useWidth<E extends HTMLElement>() {
  const ref = useRef<E>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** A round number at or above the peak, so the top gridline reads cleanly. */
function niceMax(peak: number): number {
  if (peak <= 5) return 5;
  const magnitude = 10 ** Math.floor(Math.log10(peak));
  for (const step of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) {
    if (peak <= step * magnitude) return step * magnitude;
  }
  return 10 * magnitude;
}

const H = 190;
const TOP = 26;
const BOTTOM = 26;
const SIDE = 10;

/** Visits per day: one line with a light wash under it, read by sliding a finger or pointer along it. */
export function VisitsChart({ days }: { days: DayStat[] }) {
  const t = useT();
  const lang = useLang();
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const max = niceMax(Math.max(...days.map((d) => d.visits)));
  const plot = Math.max(width - SIDE * 2, 1);
  const x = (i: number) => SIDE + (days.length === 1 ? plot / 2 : (i / (days.length - 1)) * plot);
  const y = (value: number) => TOP + (1 - value / max) * (H - TOP - BOTTOM);
  const line = days.map((d, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(d.visits).toFixed(1)}`).join(" ");
  const last = days.length - 1;
  const at = hover ?? last;
  const nearest = (clientX: number, box: DOMRect) =>
    Math.min(last, Math.max(0, Math.round(((clientX - box.left - SIDE) / plot) * last)));

  return (
    <div ref={ref} className="relative">
      {/* The readout: the hovered day, or the latest one. Values lead, labels follow. */}
      <p className="flex flex-wrap items-baseline gap-x-2 text-[14px] text-muted" aria-live="polite">
        <span className="text-[22px] font-bold leading-none text-deep">{days[at].visits.toLocaleString()}</span>
        <span>{lowerVisits(t, days[at].visits)}</span>
        <span aria-hidden="true">·</span>
        <span>{salesText(t, days[at].sales)}</span>
        <span aria-hidden="true">·</span>
        <span>{dayLabel(days[at].day, lang, true)}</span>
      </p>

      {width > 0 && (
        <svg
          width={width}
          height={H}
          className="mt-1 block touch-pan-y select-none outline-none"
          role="img"
          aria-label={t("anVisitsPerDay")}
          tabIndex={0}
          onPointerMove={(e) => setHover(nearest(e.clientX, e.currentTarget.getBoundingClientRect()))}
          onPointerDown={(e) => setHover(nearest(e.clientX, e.currentTarget.getBoundingClientRect()))}
          onPointerLeave={() => setHover(null)}
          onBlur={() => setHover(null)}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") setHover(Math.max(0, at - 1));
            if (e.key === "ArrowRight") setHover(Math.min(last, at + 1));
          }}
        >
          {[0, max / 2, max].map((tick) => (
            <g key={tick}>
              <line x1={SIDE} x2={width - SIDE} y1={y(tick)} y2={y(tick)} stroke="var(--line)" strokeWidth={1} />
              {/* A halo in the card color keeps the tick readable where the line crosses it. */}
              <text
                x={SIDE}
                y={y(tick) - 5}
                stroke="var(--card)"
                strokeWidth={4}
                paintOrder="stroke"
                className="fill-muted text-[11px] [font-variant-numeric:tabular-nums]"
              >
                {tick.toLocaleString()}
              </text>
            </g>
          ))}
          <path d={`${line} L${x(last).toFixed(1)} ${y(0)} L${x(0).toFixed(1)} ${y(0)} Z`} fill="var(--teal)" fillOpacity={0.1} />
          <path d={line} fill="none" stroke="var(--teal)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {hover != null && <line x1={x(at)} x2={x(at)} y1={TOP - 8} y2={y(0)} stroke="var(--muted)" strokeWidth={1} />}
          <circle cx={x(at)} cy={y(days[at].visits)} r={5} fill="var(--teal)" stroke="var(--card)" strokeWidth={2} />
          {[0, Math.floor(last / 2), last]
            .filter((i, index, all) => all.indexOf(i) === index)
            .map((i) => (
              <text
                key={i}
                x={x(i)}
                y={H - 6}
                textAnchor={i === 0 ? "start" : i === last ? "end" : "middle"}
                className="fill-muted text-[11px]"
              >
                {dayLabel(days[i].day, lang)}
              </text>
            ))}
        </svg>
      )}

      <table className="sr-only">
        <caption>{t("anVisitsPerDay")}</caption>
        <thead>
          <tr>
            <th>{t("anDay")}</th>
            <th>{t("kVisits")}</th>
            <th>{t("kSales")}</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.day}>
              <td>{dayLabel(d.day, lang, true)}</td>
              <td>{d.visits}</td>
              <td>{d.sales}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** "visitas" without the number, for the readout that shows the number large. */
function lowerVisits(t: T, n: number): string {
  return visitsText(t, n).replace(/^[\d.,\s]+/, "");
}

/** Visits by store, largest first. The bar is the magnitude; the mark and name say which store. */
export function StoreBars({ stores }: { stores: StoreStat[] }) {
  const t = useT();
  const max = Math.max(...stores.map((s) => s.visits), 1);
  return (
    <ul className="flex flex-col gap-3.5">
      {stores.map((s) => (
        <li key={s.platform} className="group">
          <div className="flex items-center gap-2.5">
            <PlatformMark id={s.platform} size={26} />
            <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-ink">{platformMeta(s.platform).name}</span>
            <span className="shrink-0 text-[13px] text-muted">{salesText(t, s.sales)}</span>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-3 flex-1">
              <div
                className="h-full min-w-1 rounded-r-[4px] bg-teal transition-opacity group-hover:opacity-80"
                style={{ width: `${(s.visits / max) * 100}%` }}
              />
            </div>
            <span className="w-14 shrink-0 text-right text-[14px] font-bold tabular-nums text-deep">{s.visits.toLocaleString()}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * A headline number with its change against the period before. The arrow and
 * the sign carry the direction; color only repeats it.
 */
export function Stat({ label, value, delta, note, extra }: { label: string; value: string; delta?: number | null; note?: string; extra?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col rounded-2xl border border-line bg-card p-4">
      <p className="text-[13px] font-semibold leading-snug text-muted">{label}</p>
      <p className="mt-1 text-[24px] font-extrabold tracking-tight leading-tight text-deep sm:text-[30px]">{value}</p>
      {extra}
      {delta != null ? (
        <p className={`mt-auto flex items-center gap-1 pt-1.5 text-[12px] font-semibold ${delta > 0 ? "text-ok" : delta < 0 ? "text-accent-ink" : "text-muted"}`}>
          {delta !== 0 && <Icon name={delta > 0 ? "trendUp" : "trendDown"} size={14} strokeWidth={2.4} />}
          {delta > 0 ? "+" : ""}
          {delta}%
        </p>
      ) : (
        note && <p className="mt-auto pt-1.5 text-[12px] text-muted">{note}</p>
      )}
    </div>
  );
}
