"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, MouseEvent, ReactNode, TouchEvent } from "react";
import { createPortal } from "react-dom";
import { useModal, useSynligFlate, useTelefon } from "./kroker";
import { antallTreff, elementNokkel, flatListe, flytt, markertIndeks, modEnterRad } from "./modell";
import type { PalettElement, PalettGruppe, PalettRad } from "./modell";
import { TEKSTER } from "./tekster";
import type { PalettTekster } from "./tekster";

/** Standard øvre grense for telefonsiden, i CSS-piksler. Under den fyller paletten skjermen. */
export const PALETT_TELEFON_BREDDE = 640;

const LANGTRYKK_MS = 500;

export interface PalettProps {
  apen: boolean;
  onApenEndre: (apen: boolean) => void;
  /** Teksten i søkefeltet. Eies av den som henter treffene. */
  sporring: string;
  onSporringEndre: (tekst: string) => void;
  /** Treffene i visningsrekkefølge. Komponenten sorterer ingenting; `ranger` finnes for den som trenger det. */
  grupper: readonly PalettGruppe[];
  /** Et søk er på vei. Gruppene som står, er fra forrige svar og byttes når det nye kommer. */
  laster?: boolean;
  /**
   * Gruppene som står, svarer ikke på teksten i feltet ennå (de er fra forrige søk). Enter venter da på svaret i stedet for å åpne feil rad. Sett den
   * bare sammen med `laster`, og la begge gjelde fra første tastetrykk. Utelatt når appen filtrerer det som står, mens den venter på resten.
   */
  foreldet?: boolean;
  /** Søket feilet. Gruppene som står, virker fortsatt. */
  feil?: string | null;
  /** Brukeren valgte en rad. `nyFane` er ⌘/Ctrl + Enter, ⌘-klikk eller midtklikk. Appen åpner siden eller utfører handlingen, og lukker paletten. */
  onVelg: (rad: PalettRad, valg: { readonly nyFane: boolean }) => void;
  /** Tegner ikonet foran en rad. Utelatt: ingen ikoner. */
  ikon?: (rad: PalettRad) => ReactNode;
  /**
   * Tegner innholdet i en rad (tittel, merker, …). Utelatt: tittel, undertekst, merknad og merke/snarvei som i dag.
   * Markering, klikk og roller eies fortsatt av pakken.
   */
  radInnhold?: (rad: PalettRad) => ReactNode;
  /**
   * Meny for en rad (høyreklikk og langt trykk). Tegnes inne i dialogen, så den ikke blir inert under et modalt `<dialog>`.
   * Returner `null` for rader uten meny. Menyens taster når ikke paletten; fokus går tilbake til feltet når den lukkes.
   */
  radMeny?: (rad: PalettRad) => ReactNode;
  /**
   * Nøkkelen til raden som er markert for et nytt svar (`elementNokkel`), eller `null` for ingen. Utelatt: første treff, som før.
   * En markering brukeren har flyttet står; bare når den ikke er flyttet kalles denne.
   */
  startMarkert?: (elementer: readonly PalettElement[]) => string | null;
  /**
   * Hintet i foten ut fra den markerte raden. Utelatt: de faste ↑↓ / Enter / Esc-hintene. Antallet til høyre står.
   */
  fotHint?: (markert: PalettRad | undefined) => string;
  /**
   * Kalles for en tast i søkefeltet før palettens egne. Returner `true` når appen har tatt den (f.eks. Tab), så paletten lar den være.
   */
  onTast?: (ev: KeyboardEvent) => boolean | void;
  /** Høyst så mange rader per gruppe før «+ n flere». */
  tak?: number;
  /** Tasten som vises i foten: «⌘» eller «Ctrl» (`useModifikator`). */
  modifikator?: "⌘" | "Ctrl";
  /** Kontekstmerket øverst (oppgaven du står på): handlingene i gruppene gjelder den. */
  kontekst?: { readonly tekst: string; readonly ikon?: ReactNode };
  /**
   * Øvre grense for telefonsiden i CSS-piksler (standard {@link PALETT_TELEFON_BREDDE}). Under den er paletten en side.
   * Utsikt bruker 960 (60rem).
   */
  telefonBredde?: number;
  tekster?: Partial<PalettTekster>;
}

/**
 * ⌘K, felles for alle appene. Henter ingenting, rangerer ingenting og vet ikke hva radene er: appen eier spørringen, treffene og hva brukeren får se,
 * komponenten eier vinduet, markeringen, tastene og utvidelsen av grupper.
 *
 * Taster: ↑↓ flytter (rundt), Home og End hopper, Enter åpner, ⌘/Ctrl + Enter åpner i ny fane (eller velger raden med `modEnter`), Esc lukker.
 * Enter før svaret har kommet, åpner første treff når det kommer.
 * Lukkeknappen er alltid synlig, for Esc finnes ikke på mobil. Under `telefonBredde` (standard 640 px) fyller paletten skjermen, med feltet nederst over tastaturet.
 *
 * Tegnes i et modalt `<dialog>` rett i `<body>`, så den virker også når den er satt inn et sted som er skjult eller har andre farger (en topplinje på
 * mobil, en mørk sidemeny). Resten av siden er inert så lenge den er åpen: et varsel som vises da, ligger under den. Bruk `feil`.
 */
export function Palett(p: PalettProps): ReactNode {
  return p.apen ? createPortal(<Vindu {...p} />, document.body) : null;
}

type MenyState = { readonly rad: PalettRad; readonly x: number; readonly y: number; readonly innhold: ReactNode };

function Vindu({
  onApenEndre, sporring, onSporringEndre, grupper, laster = false, foreldet = false, feil = null, onVelg, ikon, radInnhold, radMeny,
  startMarkert, fotHint, onTast, tak, modifikator = "⌘", kontekst, telefonBredde = PALETT_TELEFON_BREDDE, tekster,
}: PalettProps): ReactNode {
  const t = { ...TEKSTER, ...tekster };
  const vindusnavn = tekster?.vindusnavn ?? t.tittel;
  const [utvidet, setUtvidet] = useState<ReadonlySet<string>>(() => new Set());
  // Elementet brukeren flyttet markeringen til, som nøkkel og ikke radnummer: nye svar setter rader inn over. `null`: ikke flyttet; da gjelder `startMarkert` eller første treff.
  const [valgt, setValgt] = useState<string | null>(null);
  const [forrige, setForrige] = useState(sporring);
  const [meny, setMeny] = useState<MenyState | null>(null);
  // Nytt søk starter forfra, før det tegnes: ellers står markeringen fra forrige søk et øyeblikk, og Enter treffer den.
  if (forrige !== sporring) {
    setForrige(sporring);
    setUtvidet(new Set());
    setValgt(null);
    setMeny(null);
  }
  const dialogRef = useRef<HTMLDialogElement>(null);
  const feltRef = useRef<HTMLInputElement>(null);
  const menyRef = useRef<HTMLDivElement>(null);
  const listeId = useId();
  useModal(dialogRef, feltRef);
  const synlig = useSynligFlate();
  const telefon = useTelefon(telefonBredde);

  const elementer = useMemo(() => flatListe(grupper, utvidet, tak), [grupper, utvidet, tak]);
  const treff = antallTreff(grupper);
  const hurtigRad = modEnterRad(grupper);
  const aktiv = markertIndeks(elementer, valgt, startMarkert);
  const aktivElement = aktiv >= 0 ? elementer[aktiv] : undefined;
  const markertRad = aktivElement?.art === "rad" ? aktivElement.rad : undefined;

  // Er elementet borte, holder paletten seg til det den falt tilbake på.
  useEffect(() => {
    if (valgt !== null && aktivElement !== undefined && elementNokkel(aktivElement) !== valgt) setValgt(elementNokkel(aktivElement));
  }, [valgt, aktivElement]);

  const elementId = (i: number): string => `${listeId}-${i}`;
  const aktivId = aktiv >= 0 ? elementId(aktiv) : undefined;
  // En flyttet rad skal være synlig også når lista rundt den endres. Uten flytting ruller nye svar ikke lista tilbake.
  const rekkefolge = valgt === null ? "" : elementer.map(elementNokkel).join("\n");
  useEffect(() => {
    if (aktivId !== undefined) document.getElementById(aktivId)?.scrollIntoView?.({ block: "nearest" });
  }, [aktivId, rekkefolge]);

  // Søket Enter ble trykket på før svaret kom. Første treff åpnes når det kommer, men aldri en rad som skriver, og ikke hvis brukeren har gjort noe annet imens.
  const enterVenter = useRef<string | null>(null);
  useEffect(() => {
    if (enterVenter.current === null) return;
    const samme = enterVenter.current === sporring;
    if (laster && samme) return;
    enterVenter.current = null;
    const forste = elementer[0];
    if (samme && feil === null && valgt === null && forste?.art === "rad" && forste.rad.skriver !== true) onVelg(forste.rad, { nyFane: false });
  }, [laster, sporring, feil, valgt, elementer, onVelg]);

  const lukkMeny = (): void => {
    setMeny(null);
    feltRef.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (meny === null) return;
    const utenfor = (ev: Event): void => {
      const mal = ev.target;
      if (mal instanceof Node && menyRef.current?.contains(mal)) return;
      lukkMeny();
    };
    // Capture: så et klikk på en rad lukker menyen før radens egen handling.
    document.addEventListener("pointerdown", utenfor, true);
    return () => document.removeEventListener("pointerdown", utenfor, true);
  }, [meny]);

  const lukk = (): void => onApenEndre(false);
  const marker = (i: number): void => {
    const el = elementer[i];
    if (el !== undefined) setValgt(elementNokkel(el));
  };
  const utfor = (el: PalettElement | undefined, nyFane: boolean): void => {
    if (el === undefined) return;
    if (el.art === "alle") return onVelg({ id: `alle:${el.gruppe}`, tittel: t.seAlle(el.totalt), href: el.href }, { nyFane });
    if (el.art === "rad") return onVelg(el.rad, { nyFane });
    const neste = new Set(utvidet).add(el.gruppe);
    setUtvidet(neste);
    // Sto markeringen på «+ n flere», går den til den første raden som ble avdekket. Ellers blir den på raden sin.
    const paFlere = aktivElement !== undefined && elementNokkel(aktivElement) === elementNokkel(el);
    const etter = paFlere ? flatListe(grupper, neste, tak)[aktiv] : aktivElement;
    if (etter !== undefined) setValgt(elementNokkel(etter));
  };

  const apneMeny = (rad: PalettRad, x: number, y: number): void => {
    const innhold = radMeny?.(rad);
    if (innhold == null) return;
    setMeny({ rad, x, y, innhold });
  };

  const tast = (ev: KeyboardEvent): void => {
    if (ev.nativeEvent.isComposing) return; // IME: Enter velger et tegn, ikke en rad.
    if (ev.key === "Escape") {
      // Bare paletten lukkes, ikke også panelet under den. En åpen radmeny lukkes først.
      ev.preventDefault();
      ev.stopPropagation();
      if (meny !== null) return lukkMeny();
      return lukk();
    }
    if (ev.target !== feltRef.current) return;
    if (onTast?.(ev) === true) return;
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
      ev.preventDefault();
      const ned = ev.key === "ArrowDown";
      marker(aktiv < 0 ? (ned ? 0 : elementer.length - 1) : flytt(aktiv, ned ? 1 : -1, elementer.length));
    } else if (ev.key === "Home" || ev.key === "End") {
      if (elementer.length === 0) return;
      ev.preventDefault();
      marker(ev.key === "Home" ? 0 : elementer.length - 1);
    } else if (ev.key === "Enter") {
      ev.preventDefault();
      const mod = ev.metaKey || ev.ctrlKey;
      // ⌘/Ctrl + Enter velger raden som har bedt om det, ellers åpner den markerte i ny fane.
      if (mod && hurtigRad !== undefined) return onVelg(hurtigRad, { nyFane: false });
      if (!mod && laster && valgt === null && sporring.trim() !== "" && (foreldet || aktivElement === undefined)) {
        enterVenter.current = sporring;
        return;
      }
      utfor(aktivElement, mod);
    }
  };

  const tomtSok = sporring.trim();
  let nesteIndeks = 0;
  return (
    // `role` er skrevet ut fordi appene finner vinduet med `[role='dialog']` før en enkelttast får virke på siden bak.
    <dialog
      ref={dialogRef}
      role="dialog"
      className="palett"
      aria-label={vindusnavn}
      {...(telefon ? { "data-telefon": "" } : {})}
      style={synlig}
      onKeyDown={tast}
      onCancel={(ev) => {
        ev.preventDefault();
        if (meny !== null) lukkMeny();
        else lukk();
      }}
      onMouseDown={(ev) => {
        if (ev.target === ev.currentTarget) lukk();
      }}
    >
      <div className="palett-panel">
        <p className="palett-tittel" aria-hidden="true">{t.tittel}</p>
        {kontekst ? (
          <div className="palett-kontekst">
            <span className="palett-merke">
              {kontekst.ikon}
              <span className="palett-kutt">{kontekst.tekst}</span>
            </span>
          </div>
        ) : null}
        <div className="palett-felt">
          <Tegn d="m21 21-4.34-4.34M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z" />
          <input
            ref={feltRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listeId}
            aria-autocomplete="list"
            aria-activedescendant={aktivId}
            aria-label={t.feltnavn}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="go"
            placeholder={t.plassholder}
            value={sporring}
            onChange={(ev) => onSporringEndre(ev.target.value)}
          />
        </div>
        <button type="button" className="palett-lukk" aria-label={t.lukk} onClick={lukk}>
          <Tegn d="M18 6 6 18M6 6l12 12" />
        </button>
        {/* Et trykk i lista tar ikke fokus fra feltet: pilene virker etterpå, og tastaturet blir stående på mobil. */}
        <div id={listeId} role="listbox" aria-label={t.treffliste} className="palett-liste" onMouseDown={(ev) => ev.preventDefault()}>
          {feil !== null ? <p role="alert" className="palett-feil">{feil}</p> : null}
          {treff === 0 && !laster ? <p className="palett-tom">{tomtSok === "" ? t.tomtFelt : t.ingenTreff(tomtSok)}</p> : null}
          {grupper.map((g) =>
            g.rader.length === 0 ? null : (
              <div key={g.id} role="group" aria-label={g.tittel}>
                <div role="presentation" className="palett-gruppe">{g.tittel}</div>
                {elementer.filter((e) => e.gruppe === g.id).map((el) => {
                  const i = nesteIndeks++;
                  return (
                    <Rad
                      key={elementNokkel(el)}
                      id={elementId(i)}
                      element={el}
                      markert={i === aktiv}
                      ikon={ikon}
                      radInnhold={radInnhold}
                      harMeny={radMeny !== undefined && el.art === "rad"}
                      t={t}
                      onMarker={() => marker(i)}
                      onVelg={(nyFane) => utfor(el, nyFane)}
                      {...(el.art === "rad" ? { onMeny: (x: number, y: number) => apneMeny(el.rad, x, y) } : {})}
                    />
                  );
                })}
              </div>
            ),
          )}
        </div>
        <div className="palett-fot">
          {fotHint !== undefined ? (
            <span className="palett-hint palett-kutt">{fotHint(markertRad)}</span>
          ) : (
            <>
              <span className="palett-hint"><kbd>↑↓</kbd> {t.hintNaviger}</span>
              <span className="palett-hint"><kbd>Enter</kbd> {t.hintApne}</span>
              <span className="palett-hint"><kbd>{modifikator} Enter</kbd> {hurtigRad?.modEnter ?? t.hintNyFane}</span>
              <span className="palett-hint"><kbd>Esc</kbd> {t.hintLukk}</span>
            </>
          )}
          <span role="status" aria-live="polite" className="palett-antall">{laster ? t.laster : t.antall(treff)}</span>
        </div>
      </div>
      {meny !== null && dialogRef.current !== null
        ? createPortal(
            <div
              ref={menyRef}
              className="palett-meny"
              role="menu"
              style={{ left: meny.x, top: meny.y }}
              onKeyDown={(ev) => {
                // Menyens taster (↑↓, Enter, Esc) skal ikke nå palettens markering eller lukke den.
                ev.stopPropagation();
                if (ev.key === "Escape") {
                  ev.preventDefault();
                  lukkMeny();
                }
              }}
              onMouseDown={(ev) => ev.stopPropagation()}
              onPointerDown={(ev) => ev.stopPropagation()}
            >
              {meny.innhold}
            </div>,
            dialogRef.current,
          )
        : null}
    </dialog>
  );
}

function Rad({ id, element, markert, ikon, radInnhold, harMeny, t, onMarker, onVelg, onMeny }: {
  id: string;
  element: PalettElement;
  markert: boolean;
  ikon: PalettProps["ikon"];
  radInnhold: PalettProps["radInnhold"];
  harMeny: boolean;
  t: PalettTekster;
  onMarker: () => void;
  onVelg: (nyFane: boolean) => void;
  onMeny?: (x: number, y: number) => void;
}): ReactNode {
  const trykkRef = useRef<number | null>(null);
  const ryddTrykk = (): void => {
    if (trykkRef.current !== null) {
      window.clearTimeout(trykkRef.current);
      trykkRef.current = null;
    }
  };
  useEffect(() => () => ryddTrykk(), []);

  const felles = { id, role: "option", "aria-selected": markert, tabIndex: -1, onPointerMove: onMarker } as const;
  // Alltid via appen: åpner nettleseren også selv (⌘-klikk, eksterne rader), blir det to faner.
  const klikk = (ev: MouseEvent): void => {
    if (ev.type === "auxclick" && ev.button !== 1) return; // Høyreklikk er nettleserens meny — eller vår, via contextmenu.
    ev.preventDefault();
    onVelg(ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button === 1);
  };
  const menyHendelser = harMeny && onMeny !== undefined
    ? {
        onContextMenu: (ev: MouseEvent): void => {
          ev.preventDefault();
          ev.stopPropagation();
          ryddTrykk();
          onMeny(ev.clientX, ev.clientY);
        },
        // Langt trykk på touch. Mus bruker høyreklikk (`contextmenu`).
        onTouchStart: (ev: TouchEvent): void => {
          const t = ev.touches[0];
          if (t === undefined) return;
          ryddTrykk();
          const { clientX: x, clientY: y } = t;
          trykkRef.current = window.setTimeout(() => {
            trykkRef.current = null;
            onMeny(x, y);
          }, LANGTRYKK_MS);
        },
        onTouchEnd: ryddTrykk,
        onTouchCancel: ryddTrykk,
        onTouchMove: ryddTrykk,
      }
    : {};

  if (element.art === "flere") {
    return (
      <button type="button" {...felles} className="palett-rad palett-mer" onClick={() => onVelg(false)}>
        <span aria-hidden="true" className="palett-ikon">+</span>
        <span>{t.flere(element.antall)}</span>
      </button>
    );
  }
  if (element.art === "alle") {
    return (
      <a {...felles} href={element.href} className="palett-rad palett-mer" onClick={klikk} onAuxClick={klikk}>
        <span aria-hidden="true" className="palett-ikon"><Tegn d="M5 12h14M12 5l7 7-7 7" /></span>
        <span>{t.seAlle(element.totalt)}</span>
      </a>
    );
  }
  const r = element.rad;
  const tegnet = ikon?.(r);
  const egendefinert = radInnhold?.(r);
  return (
    <a
      {...felles}
      href={r.href}
      {...(r.ekstern ? { target: "_blank", rel: "noreferrer noopener" } : {})}
      className="palett-rad"
      onClick={klikk}
      onAuxClick={klikk}
      {...menyHendelser}
    >
      {egendefinert !== undefined ? (
        egendefinert
      ) : (
        <>
          {tegnet ? <span aria-hidden="true" className="palett-ikon">{tegnet}</span> : null}
          <span className="palett-tekst">
            <span className="palett-radtittel palett-kutt">{r.tittel}</span>
            {r.undertekst ? <span className="palett-under palett-kutt">{r.undertekst}</span> : null}
            {r.merknad ? <span className="palett-merknad">{r.merknad}</span> : null}
          </span>
          {r.snarvei ? (
            <span className="palett-snarvei">{r.snarvei.map((tast, i) => <kbd key={i}>{tast}</kbd>)}</span>
          ) : r.merke ? (
            <span className="palett-verdi">{r.merke}</span>
          ) : null}
        </>
      )}
      {markert ? <span className="palett-enter"><Tegn d="M20 4v7a4 4 0 0 1-4 4H4M9 10l-5 5 5 5" /></span> : null}
    </a>
  );
}

function Tegn({ d }: { d: string }): ReactNode {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
