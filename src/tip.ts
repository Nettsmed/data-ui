import type { CSSProperties } from "react";
import { monthLong } from "./format";

/** «oktober 2026» → «Oktober 2026» for the tip title (design-reference). */
export const monthTitle = (month: string) => {
  const s = monthLong(month);
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export function tipStyle(i: number, n: number): CSSProperties {
  const mid = ((i + 0.5) / Math.max(1, n)) * 100;
  return {
    left: `clamp(0px, calc(${mid}% - 114px), calc(100% - 228px))`,
    top: -4,
  };
}

