// Demoside: en oppdiktet app med ⌘K. ?tema=nettsmed|ltu|mork og ?tilstand=tom|treff|laster|feil|ingen|meny åpner den rett i en tilstand.
// ?telefon=960 ber om telefonside opp til den bredden (CSS-piksler), for skjermbilder under 60rem.
import { StrictMode, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Palett, elementNokkel, lagNylig, nyligGruppe, ranger, useModifikator, usePalettSnarvei } from "../src";
import type { PalettElement, PalettGruppe, PalettRad } from "../src";
import "../styles/palett.css";
import "./tokens.css";

const adresse = new URLSearchParams(location.search);
const tilstand = adresse.get("tilstand");
const telefonParam = adresse.get("telefon");
const telefonBredde = telefonParam !== null && Number(telefonParam) > 0 ? Number(telefonParam) : undefined;
document.documentElement.dataset["tema"] = adresse.get("tema") ?? "nettsmed";

const rad = (ikon: string, tittel: string, undertekst?: string, merke?: string): PalettRad =>
  ({ id: `${ikon}:${tittel}`, tittel, href: `/${ikon}/${encodeURIComponent(tittel)}`, ikon, ...(undertekst ? { undertekst } : {}), ...(merke ? { merke } : {}) });
const SIDER = ["Oversikt", "Kunder", "Prosjekter", "Oppgaver", "Avtaler", "Timer", "Innstillinger"].map((s) => rad("side", s));
const KUNDER = [["Nordvik AS", "nordvik.example", "12 000 kr"], ["Havbris", "havbris.example", "8 400 kr"], ["Solvik kommune", "solvik.example", "31 000 kr"]].map(([a, b, c]) => rad("kunde", a!, b, c));
const OPPGAVER = ["Skriv tekster til forsiden", "Rett kontaktskjemaet", "Drift desember", "Ny logo i bunnen", "Flytt domenet", "Test bestilling på mobil", "Oppdater vilkårene"]
  .map((s, i) => rad("oppgave", s, `Havbris · NS-${101 + i}`));
const HANDLINGER: PalettRad[] = [
  { id: "h:ferdig", tittel: "Marker som ferdig", href: "#", ikon: "handling", snarvei: ["F"] },
  { id: "h:lenke", tittel: "Kopier lenke", href: "#", ikon: "handling", snarvei: ["⌘", "."] },
];
const TEGN: Record<string, string> = {
  side: "M5 12h14M12 5l7 7-7 7", kunde: "M16 21v-2a4 4 0 0 0-8 0v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8", oppgave: "m4 12 5 5L20 6", handling: "M13 2 4 14h7l-1 8 9-12h-7z",
  ny: "M12 5v14M5 12h14",
};
const tegn = (r: PalettRad) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={TEGN[r.ikon ?? "side"]} /></svg>;
const nylig = lagNylig({ nokkel: "palett-demo" });
if (tilstand !== null) {
  nylig.tom();
  for (const p of [["oppgave", "NS-102", "Rett kontaktskjemaet"], ["kunde", "1", "Havbris"]]) nylig.registrer({ type: p[0]!, id: p[1]!, tittel: p[2]!, undertekst: p[0]!, href: "/" + p[1] });
}

const grupper = (q: string, poster: ReturnType<typeof nylig.les>): PalettGruppe[] => {
  const finn = (rader: PalettRad[]) => ranger(rader, q, (r) => ({ tittel: r.tittel, ...(r.undertekst ? { undertekst: r.undertekst } : {}) }));
  const sist = nyligGruppe(poster, q);
  const ut: PalettGruppe[] = [
    ...(sist ? [sist] : []),
    { id: "sider", tittel: "Sider", rader: finn(SIDER) },
    { id: "kunder", tittel: "Kunder", rader: q ? finn(KUNDER) : [] },
    { id: "oppgaver", tittel: "Oppgaver", rader: q ? finn(OPPGAVER) : [] },
    { id: "handlinger", tittel: "Handlinger", rader: finn(HANDLINGER), utenTak: true },
  ];
  if (q) ut.push({ id: "ny", tittel: "Ny oppgave", rader: [{ id: "ny", tittel: `Ny oppgave: «${q}»`, href: "#", ikon: "ny", modEnter: "ny oppgave", skriver: true }] });
  return ut;
};

/** Første treff som ikke skriver, ellers ingen — som Utsikt når «Ny oppgave» står først uten at setningen ber om den. */
const startUtenSkriver = (elementer: readonly PalettElement[]): string | null => {
  const treff = elementer.find((e) => e.art !== "rad" || e.rad.skriver !== true);
  return treff ? elementNokkel(treff) : null;
};

function Demo() {
  const [apen, setApen] = useState(tilstand !== null);
  const [q, setQ] = useState(tilstand === "treff" || tilstand === "laster" || tilstand === "feil" || tilstand === "meny" ? "havbris" : tilstand === "ingen" ? "xyzzy" : "");
  const [sist, setSist] = useState("");
  const [poster, setPoster] = useState(nylig.les);
  const modifikator = useModifikator();
  usePalettSnarvei(() => setApen((a) => !a));
  const g = useMemo(() => (tilstand === "ingen" && q === "xyzzy" ? [] : grupper(q, poster)), [q, poster]);
  const utsiktDemo = tilstand === "meny" || telefonBredde !== undefined;
  return (
    <main>
      <h1>@nettsmed/palett</h1>
      <p>Trykk {modifikator} K, eller knappen. Alt innhold er oppdiktet.</p>
      <button type="button" onClick={() => setApen(true)}>Søk</button>
      <nav>{["nettsmed", "ltu", "mork"].map((t) => <a key={t} href={`?tema=${t}`}>{t}</a>)}</nav>
      <p role="status">{sist}</p>
      <Palett
        apen={apen} onApenEndre={setApen} sporring={q} onSporringEndre={setQ} grupper={g} ikon={tegn} modifikator={modifikator}
        laster={tilstand === "laster"} feil={tilstand === "feil" ? "Søket svarte ikke. Sidene virker fortsatt." : null}
        {...(tilstand === "treff" || tilstand === "meny" ? { kontekst: { tekst: "NS-102 Rett kontaktskjemaet" } } : {})}
        {...(utsiktDemo
          ? {
              startMarkert: startUtenSkriver,
              telefonBredde: telefonBredde ?? 640,
              tekster: { tittel: "Søk", vindusnavn: "Søk i demoen" },
              fotHint: (r) => (r?.skriver ? "↵ lager oppgaven · Tab åpner vinduet" : r ? `Enter åpner «${r.tittel}»` : "↑↓ velg · ↵ åpne"),
              radInnhold: (r) => (
                <>
                  <span aria-hidden="true" className="palett-ikon">{tegn(r)}</span>
                  <span className="palett-tekst">
                    <span className="palett-radtittel palett-kutt">{r.tittel}</span>
                    {r.undertekst ? <span className="palett-under palett-kutt">{r.undertekst}</span> : null}
                  </span>
                  {r.ikon === "oppgave" ? <span className="palett-verdi">TSK</span> : r.merke ? <span className="palett-verdi">{r.merke}</span> : null}
                </>
              ),
              radMeny: (r) => (
                <button type="button" role="menuitem" style={{ display: "block", width: "100%", margin: 0, padding: "8px 12px", border: 0, background: "transparent", textAlign: "left", font: "inherit", color: "inherit", cursor: "pointer" }}
                  onClick={() => { setSist(`Meny: kopierte «${r.tittel}»`); setApen(false); }}>
                  Kopier lenke
                </button>
              ),
              onTast: (ev) => {
                if (ev.key !== "Tab" || ev.shiftKey) return;
                ev.preventDefault();
                setSist(`Tab med «${q}»`);
                setApen(false);
                return true;
              },
            }
          : {})}
        onVelg={(r, { nyFane }) => {
          setSist(`Valgte «${r.tittel}»${nyFane ? " i ny fane" : ""}`);
          if (r.href !== "#") setPoster(nylig.registrer({ type: r.ikon ?? "side", id: r.id, tittel: r.tittel, href: r.href, ...(r.undertekst ? { undertekst: r.undertekst } : {}) }));
          setQ("");
          setApen(false);
        }}
      />
    </main>
  );
}
createRoot(document.getElementById("rot")!).render(<StrictMode><Demo /></StrictMode>);
