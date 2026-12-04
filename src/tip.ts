import type { CSSProperties } from "react";
import { monthLong } from "./format";

/** «desember 2026», with «(t.o.m. 4.)» after a month that is cut at a day (`through` is an ISO date from the app). */
export const monthName = (month: string, through?: string) =>
  through ? `${monthLong(month)} (t.o.m. ${Number(through.slice(8, 10))}.)` : monthLong(month);

/** «oktober 2026» → «Oktober 2026» for the tip title (design-reference). */
export const monthTitle = (month: string, through?: string) => {
  const s = monthName(month, through);
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export function tipStyle(i: number, n: number): CSSProperties {
  const mid = ((i + 0.5) / Math.max(1, n)) * 100;
  return {
    left: `clamp(0px, calc(${mid}% - 114px), calc(100% - 228px))`,
    top: -4,
  };
}

