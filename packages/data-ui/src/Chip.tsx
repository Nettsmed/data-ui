// The one way a figure shows its change (DESIGN.md § KpiField): a chip with arrow, signed kr (or points for a
// ratio) and the percent, toned by `direction` as the app gives it (success good, warning bad, never danger).
// The chip decides nothing: the arrow follows the sign of `amount`, the colour follows `direction`.
import { Icon } from "./icons";
import { percent, signed, signedRatio } from "./format";
import type { Direction } from "./types";

export type ChipChange = { amount: number; ratio: number | null; direction: Direction };

export type ChipProps = {
  change: ChipChange;
  /** What the change is against («året før»); null: «Ingen sammenligning valgt» instead of a chip. */
  compare: string | null;
  unit?: "kr" | "ratio";
};

export const arrow = (amount: number) => (amount > 0 ? "arrowUp" : amount < 0 ? "arrowDown" : "minus");

export function Chip({ change, compare, unit = "kr" }: ChipProps) {
  if (compare === null) return <span className="nocmp">Ingen sammenligning valgt</span>;
  const amount = unit === "ratio" ? signedRatio(change.amount) : `${signed(change.amount)} kr`;
  return (
    <span className={`chip ${change.direction}`}>
      <Icon name={arrow(change.amount)} />
      <span className="num">{amount}</span>
      {change.ratio !== null && <span className="num">· {percent(change.ratio)}</span>}
    </span>
  );
}
