"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, RefObject } from "react";
import { erPalettSnarvei } from "./modell";

/**
 * ⌘K / Ctrl+K åpner og lukker paletten fra hvor som helst på siden, også mens et felt har fokus. Lytteren sitter i capture-fasen, så snarveien virker
 * selv om noe annet stopper tastetrykket. På Mac får tekstfelt beholde Ctrl+K. Bare akkurat ⌘/Ctrl + K (`erPalettSnarvei`). `unntatt` lar ⌘K beholde sin egen betydning et sted, f.eks.
 * lenke i en teksteditor: gi `(mål) => mål.closest(".ProseMirror") !== null`.
 */
export function usePalettSnarvei(onVeksle: () => void, unntatt?: (mal: Element) => boolean): void {
  const ref = useRef({ onVeksle, unntatt });
  ref.current = { onVeksle, unntatt };
  useEffect(() => {
    const lytt = (ev: KeyboardEvent): void => {
      if (!erPalettSnarvei(ev) || erMacsEgen(ev)) return;
      if (ev.target instanceof Element && ref.current.unntatt?.(ev.target) === true) return;
      ev.preventDefault();
      ev.stopPropagation();
      ref.current.onVeksle();
    };
    document.addEventListener("keydown", lytt, true);
    return () => document.removeEventListener("keydown", lytt, true);
  }, []);
}

function erApple(): boolean {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  return /mac|iphone|ipad|ipod/i.test(nav.userAgentData?.platform || nav.platform || "");
}

/** På en Mac sletter Ctrl+K resten av linja i et tekstfelt. Der er bare ⌘K snarveien vår. */
function erMacsEgen(ev: KeyboardEvent): boolean {
  if (ev.metaKey || !erApple() || !(ev.target instanceof HTMLElement)) return false;
  return ev.target.isContentEditable || ev.target.matches("input, textarea");
}

/** «⌘» på Apple-maskiner, ellers «Ctrl». Før klienten har hydrert gjettes ⌘, så server og klient gir samme markup. */
export function useModifikator(): "⌘" | "Ctrl" {
  const [mod, setMod] = useState<"⌘" | "Ctrl">("⌘");
  useEffect(() => {
    if (!erApple()) setMod("Ctrl");
  }, []);
  return mod;
}

/**
 * Åpner et `<dialog>` som modal og gir feltet fokus, og lukker det igjen når paletten forsvinner. Nettleseren holder fokus inne, gjør resten av siden
 * inert og gir fokus tilbake til det som hadde det. Kjører i samme trykk som åpnet den (layout effect), ellers kommer ikke tastaturet opp på iOS.
 */
export function useModal(dialog: RefObject<HTMLDialogElement | null>, felt: RefObject<HTMLInputElement | null>): void {
  useLayoutEffect(() => {
    const el = dialog.current;
    if (el === null) return;
    const forrige = document.activeElement;
    // jsdom i appenes tester har ikke showModal: da holder det at dialogen er åpen.
    if (typeof el.showModal === "function") el.showModal();
    else el.setAttribute("open", "");
    felt.current?.focus({ preventScroll: true });
    return () => {
      if (typeof el.close === "function") el.close();
      else if (forrige instanceof HTMLElement) forrige.focus({ preventScroll: true });
    };
  }, [dialog, felt]);
}

/**
 * Om paletten skal tegnes som telefonside. `bredde` er den øvre grensen i CSS-piksler (standard 640): under den er det telefon.
 * Utsikt bruker 960 (60rem). Uten `matchMedia` (jsdom) er det aldri telefon: appene tester desktop-markup.
 */
export function useTelefon(bredde: number = 640): boolean {
  const [telefon, setTelefon] = useState(false);
  useLayoutEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mql = window.matchMedia(`(max-width: ${Math.max(0, bredde) - 0.02}px)`);
    const sync = (): void => setTelefon(mql.matches);
    sync();
    mql.addEventListener("change", sync);
    return () => mql.removeEventListener("change", sync);
  }, [bredde]);
  return telefon;
}

/** Den delen av skjermen som faktisk synes, som CSS-variabler. På iOS krymper tastaturet bare `visualViewport`, så feltet nederst ville ellers ligget under det. */
export function useSynligFlate(): CSSProperties {
  const [flate, setFlate] = useState<{ topp: number; hoyde: number } | null>(null);
  useLayoutEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const mal = (): void => {
      const ny = { topp: Math.max(0, Math.round(vv.offsetTop)), hoyde: Math.round(vv.height) };
      setFlate((f) => (f !== null && f.topp === ny.topp && f.hoyde === ny.hoyde ? f : ny));
    };
    mal();
    vv.addEventListener("resize", mal);
    vv.addEventListener("scroll", mal);
    return () => {
      vv.removeEventListener("resize", mal);
      vv.removeEventListener("scroll", mal);
    };
  }, []);
  return flate === null || flate.hoyde === 0 ? {} : ({ "--palett-synlig-topp": `${flate.topp}px`, "--palett-synlig-hoyde": `${flate.hoyde}px` } as CSSProperties);
}
