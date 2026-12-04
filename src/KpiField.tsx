"use client";
// A KPI field (DESIGN.md § KpiField): label and period on top, the figure (with an optional Sparkline), optional
// lines under it, and a foot with the change as a `Chip`. A button that opens the drill-down (`onOpen`) or, with
// `href`, a link. Everything it shows arrives computed and formatted by the app, including the screen-reader label.
import type { ReactElement } from "react";
import { Chip, type ChipProps } from "./Chip";
import { Sparkline } from "./Sparkline";

export type KpiFieldProps = {
  label: string;
  /** The period the figure covers («Per 30.11.2026»). */
  when: string;
  /** The figure, formatted («1 250 000 kr»). */
  value: string;
  /** The change: `Chip` props (the field draws the one `Chip`), or a prepared element for a missing comparison. */
  chip?: ChipProps | ReactElement;
  sparkline?: { values: number[]; kind: "bar" | "line" };
  /** Muted lines under the figure («ujustert 1 100 000 kr»). */
  sub?: string | string[];
  /** A short flag in the foot, toned warn or ok («2 forfalt»). Never danger: negative is not an error. */
  badge?: { text: string; tone: "warn" | "ok" | "neutral" };
  /** The week's change beside the chip (ADR-0020 in regnskapsanalyse). */
  week?: { text: string; title?: string };
  href?: string;
  onOpen?: () => void;
  /** The whole field read out: name, period, figure, change and what a press does. */
  ariaLabel: string;
  title?: string;
  size?: "default" | "hero" | "wide";
  testId?: string;
};

const isElement = (c: ChipProps | ReactElement): c is ReactElement => "type" in c && "props" in c;

function Foot({ chip, badge, week }: { chip: KpiFieldProps["chip"]; badge: KpiFieldProps["badge"]; week: KpiFieldProps["week"] }) {
  if (!chip && !badge && !week) return null;
  return (
    <span className="kpi-foot">
      {chip && (isElement(chip) ? chip : <Chip {...chip} />)}
      {badge && <span className={`badge ${badge.tone}`}>{badge.text}</span>}
      {week && <span className="kpi-week num" title={week.title}>{week.text}</span>}
    </span>
  );
}

export function KpiField(p: KpiFieldProps) {
  const Tag = p.href ? "a" : "button";
  const subs = p.sub === undefined ? [] : Array.isArray(p.sub) ? p.sub : [p.sub];
  const cls = `kpi${p.size === "hero" ? " kpi-hero" : ""}${p.size === "wide" ? " kpi-main" : ""}`;
  return (
    <Tag className={cls} aria-label={p.ariaLabel} title={p.title || undefined} data-testid={p.testId}
      {...(p.href ? { href: p.href } : { type: "button" as const, onClick: p.onOpen })}>
      <span className="kpi-top">
        <span className="lbl strong">{p.label}</span><span className="small muted">{p.when}</span>
      </span>
      <span className="kpi-fig">
        <span className="fig">{p.value}</span>
        {p.sparkline && <Sparkline values={p.sparkline.values} kind={p.sparkline.kind} />}
      </span>
      {subs.map((line) => <span key={line} className="small muted">{line}</span>)}
      <Foot chip={p.chip} badge={p.badge} week={p.week} />
    </Tag>
  );
}
