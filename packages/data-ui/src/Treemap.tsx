// `Treemap` (DESIGN.md § Chart): tiles arrive laid out and with their share computed by the app.
import { kr, percent } from "./format";
import type { Tile } from "./types";

/** A treemap of shares (Produktsalg); tiles arrive laid out. Values are read from the table under it. */
export function Treemap({ tiles, width, shape, label = "Produktsalg" }: {
  tiles: Tile[]; width: number; shape: "wide" | "square";
  /** What the tiles show, for the screen-reader label. */
  label?: string;
}) {
  return (
    <div className={`treemap ${shape}`} role="img" aria-label={`${label}: trekart, verdiene står i tabellen under`}>
      {tiles.map((tile) => (
        <div key={tile.key} className="tree-tile" title={`${tile.name}: ${kr(tile.net)}`} style={{
          left: `${(tile.x / width) * 100}%`, top: `${tile.y}%`,
          width: `${(tile.w / width) * 100}%`, height: `${tile.h}%`,
        }}>
          <span className="tree-tile-n">{tile.name}</span>
          <span className="tree-tile-v num">{kr(tile.net)} · {percent(tile.share).replace("+", "")}</span>
        </div>
      ))}
    </div>
  );
}
