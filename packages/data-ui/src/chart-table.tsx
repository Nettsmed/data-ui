"use client";
// «Vis som tabell» state (DESIGN.md § URL-tilstand): `?tabell=<id>` lists the charts shown as a table. The package
// owns the toggle and the URL state; the table itself is the app's, passed to a chart as `renderTable`.
import { useEffect, useState } from "react";
import { Icon } from "./icons";

const TABLE_PARAM = "tabell";
const TABLE_EVENT = "chart-tabell";

function readTableIds(): string[] {
  if (typeof window === "undefined") return [];
  const v = new URL(window.location.href).searchParams.get(TABLE_PARAM);
  return v ? v.split(",").filter(Boolean) : [];
}

function writeTableIds(ids: string[]) {
  const url = new URL(window.location.href);
  if (ids.length === 0) url.searchParams.delete(TABLE_PARAM);
  else url.searchParams.set(TABLE_PARAM, ids.join(","));
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event(TABLE_EVENT));
}

/** Whether `id` is listed in `?tabell=` (DESIGN.md § URL-tilstand). */
export function useChartTable(id: string): [boolean, (next: boolean) => void] {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const sync = () => setOn(readTableIds().includes(id));
    sync();
    window.addEventListener(TABLE_EVENT, sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener(TABLE_EVENT, sync);
      window.removeEventListener("popstate", sync);
    };
  }, [id]);
  const set = (next: boolean) => {
    const ids = new Set(readTableIds());
    if (next) ids.add(id);
    else ids.delete(id);
    writeTableIds([...ids]);
  };
  return [on, set];
}

/** Tertiary control for the section head: same numbers as the chart, in `Table`. */
export function ChartTableToggle({ id }: { id: string }) {
  const [on, set] = useChartTable(id);
  return (
    <button type="button" className="du-btn" aria-pressed={on}
      onClick={() => set(!on)}>
      <Icon name="table" small />
      {on ? "Vis som graf" : "Vis som tabell"}
    </button>
  );
}
