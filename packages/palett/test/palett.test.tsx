// Paletten i en ekte (jsdom-)DOM. Rangering og filtrering er tjenerens og testes der; her vises det brukeren møter: grupper og tak med «+ n flere»,
// tastene (↑↓ med wrap, Enter, ⌘/Ctrl + Enter, Esc), en lukkeknapp som alltid er synlig, aria-oppsettet til combobox og liste, tilstandene laster/feil/ingen treff, og snarveien.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Palett, PALETT_TAK, erPalettSnarvei, flatListe, usePalettSnarvei } from "../src";
import type { PalettProps, PalettGruppe } from "../src";

afterEach(cleanup);

const rad = (id: string, tittel: string, ekstra: object = {}) => ({ id, tittel, href: `/${id}`, ...ekstra });
const KUNDER: PalettGruppe = { id: "kunder", tittel: "Kunder", rader: ["Nordvik", "Solvik kommune", "Havbris"].map((n, i) => rad(`kunde:${i}`, n, { ikon: "kunde" as const, undertekst: "kunde" })) };
const APPER: PalettGruppe = {
  id: "apper",
  tittel: "Apper",
  rader: Array.from({ length: 8 }, (_, i) => rad(`app:${i}`, `App ${i}`, { ikon: "app" as const, merke: "12 000 kr" })),
};

function Side(p: Partial<PalettProps> & { start?: string; ved?: (q: string) => void }) {
  const [q, setQ] = React.useState(p.start ?? "");
  const { start: _s, ved, ...rest } = p;
  return (
    <Palett
      apen
      onApenEndre={() => {}}
      sporring={q}
      onSporringEndre={(n) => { setQ(n); ved?.(n); }}
      grupper={[KUNDER, APPER]}
      onVelg={() => {}}
      {...rest}
    />
  );
}

describe("visning", () => {
  it("er lukket når apen er false, og viser et felt med combobox-roller når åpen", () => {
    const { rerender } = render(<Palett apen={false} onApenEndre={() => {}} sporring="" onSporringEndre={() => {}} grupper={[]} onVelg={() => {}} />);
    expect(screen.queryByRole("combobox")).toBeNull();
    rerender(<Palett apen onApenEndre={() => {}} sporring="" onSporringEndre={() => {}} grupper={[]} onVelg={() => {}} />);
    const felt = screen.getByRole("combobox", { name: "Søk i plattformen" });
    expect(felt.getAttribute("aria-autocomplete")).toBe("list");
    expect(felt.getAttribute("aria-controls")).toBe(screen.getByRole("listbox", { name: "Treff" }).id);
  });

  it("fokus ligger i feltet når paletten åpnes", async () => {
    render(<Side />);
    expect(document.activeElement).toBe(await screen.findByRole("combobox"));
  });

  it("viser gruppene med tittel, høyst fem rader per gruppe og «+ n flere» for resten", () => {
    render(<Side />);
    const apper = screen.getByRole("group", { name: "Apper" });
    expect(within(apper).getAllByRole("option").filter((o) => o.textContent?.startsWith("App"))).toHaveLength(PALETT_TAK);
    expect(within(apper).getByRole("option", { name: /3 flere/ })).toBeTruthy();
    expect(within(screen.getByRole("group", { name: "Kunder" })).getAllByRole("option")).toHaveLength(3);
  });

  it("«+ n flere» viser resten uten å lukke paletten, og markeringen blir stående", async () => {
    const bruker = userEvent.setup();
    const onVelg = vi.fn();
    render(<Side onVelg={onVelg} />);
    await bruker.click(screen.getByRole("option", { name: /3 flere/ }));
    expect(onVelg).not.toHaveBeenCalled();
    const apper = screen.getByRole("group", { name: "Apper" });
    expect(within(apper).getAllByRole("option")).toHaveLength(8);
    expect(within(apper).queryByRole("option", { name: /flere/ })).toBeNull();
  });

  it("tjenerens totalt og flereHref gir «Se alle N» når gruppen er kuttet der", async () => {
    const onVelg = vi.fn();
    const bruker = userEvent.setup();
    const kuttet: PalettGruppe = { id: "kunder", tittel: "Kunder", rader: KUNDER.rader, totalt: 31, flereHref: "/kunder?q=a" };
    render(<Side grupper={[kuttet]} onVelg={onVelg} />);
    await bruker.click(screen.getByRole("option", { name: "Se alle 31" }));
    expect(onVelg).toHaveBeenCalledWith(expect.objectContaining({ href: "/kunder?q=a" }), { nyFane: false });
  });

  it("antall treff leses opp: radene tjeneren ga, ikke «flere»-radene", () => {
    render(<Side />);
    expect(screen.getByRole("status").textContent).toContain("11 treff");
  });

  it("viser merke og merknad på raden", () => {
    render(<Side grupper={[{ id: "f", tittel: "Filter", rader: [rad("f1", "Apper · ARR over 10 000 kr", { ikon: "filter", merke: "12 apper", merknad: "Ikke brukt: «mot sør»" })] }]} />);
    const o = screen.getByRole("option");
    expect(o.textContent).toContain("12 apper");
    expect(o.textContent).toContain("Ikke brukt: «mot sør»");
  });

  it("ingen treff: viser søket tilbake og aldri en tom boks", () => {
    render(<Side grupper={[]} start="finnesikke" />);
    expect(screen.getByText("Ingen treff på «finnesikke»")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toContain("0 treff");
  });

  it("laster: sier «Søker …» og beholder radene som står, i stedet for å tømme lista", () => {
    render(<Side laster />);
    expect(screen.getByRole("status").textContent).toContain("Søker …");
    expect(screen.getAllByRole("option").length).toBeGreaterThan(3);
  });

  it("feil: en synlig melding, og navigasjonen som står virker fortsatt", async () => {
    const bruker = userEvent.setup();
    const onVelg = vi.fn();
    render(<Side feil="Søket svarte ikke." onVelg={onVelg} />);
    expect(screen.getByRole("alert").textContent).toContain("Søket svarte ikke.");
    await bruker.click(screen.getByRole("option", { name: /Nordvik/ }));
    expect(onVelg).toHaveBeenCalled();
  });
});

describe("taster", () => {
  it("første rad er markert, ↓ flytter, og piltastene går rundt (wrap)", async () => {
    const bruker = userEvent.setup();
    render(<Side grupper={[KUNDER]} />);
    const felt = screen.getByRole("combobox");
    const valgt = () => screen.getAllByRole("option").findIndex((o) => o.getAttribute("aria-selected") === "true");
    expect(valgt()).toBe(0);
    expect(felt.getAttribute("aria-activedescendant")).toBe(screen.getAllByRole("option")[0]?.id);
    await bruker.keyboard("{ArrowDown}");
    expect(valgt()).toBe(1);
    await bruker.keyboard("{ArrowDown}{ArrowDown}");
    expect(valgt()).toBe(0);
    await bruker.keyboard("{ArrowUp}");
    expect(valgt()).toBe(2);
    await bruker.keyboard("{Home}");
    expect(valgt()).toBe(0);
    await bruker.keyboard("{End}");
    expect(valgt()).toBe(2);
  });

  it("Enter åpner den markerte raden, uten ny fane", async () => {
    const bruker = userEvent.setup();
    const onVelg = vi.fn();
    render(<Side grupper={[KUNDER]} onVelg={onVelg} />);
    await bruker.keyboard("{ArrowDown}{Enter}");
    expect(onVelg).toHaveBeenCalledWith(expect.objectContaining({ id: "kunde:1", href: "/kunde:1" }), { nyFane: false });
  });

  it("⌘ + Enter og Ctrl + Enter åpner i ny fane", async () => {
    const bruker = userEvent.setup();
    const onVelg = vi.fn();
    render(<Side grupper={[KUNDER]} onVelg={onVelg} />);
    await bruker.keyboard("{Meta>}{Enter}{/Meta}");
    await bruker.keyboard("{Control>}{Enter}{/Control}");
    expect(onVelg).toHaveBeenNthCalledWith(1, expect.objectContaining({ id: "kunde:0" }), { nyFane: true });
    expect(onVelg).toHaveBeenNthCalledWith(2, expect.objectContaining({ id: "kunde:0" }), { nyFane: true });
  });

  it("Enter på «+ n flere» utvider gruppen i stedet for å åpne noe", async () => {
    const bruker = userEvent.setup();
    const onVelg = vi.fn();
    render(<Side grupper={[APPER]} onVelg={onVelg} />);
    await bruker.keyboard("{End}{Enter}");
    expect(onVelg).not.toHaveBeenCalled();
    expect(screen.getAllByRole("option")).toHaveLength(8);
  });

  it("Enter under IME-sammensetning åpner ikke noe", () => {
    const onVelg = vi.fn();
    render(<Side grupper={[KUNDER]} onVelg={onVelg} />);
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "Enter", isComposing: true });
    expect(onVelg).not.toHaveBeenCalled();
  });

  it("Enter uten treff gjør ingenting", async () => {
    const bruker = userEvent.setup();
    const onVelg = vi.fn();
    render(<Side grupper={[]} onVelg={onVelg} />);
    await bruker.keyboard("{Enter}{ArrowDown}{End}");
    expect(onVelg).not.toHaveBeenCalled();
  });

  it("nytt søk setter markeringen tilbake til første rad og lukker utvidelser", async () => {
    const bruker = userEvent.setup();
    render(<Side />);
    await bruker.click(screen.getByRole("option", { name: /3 flere/ }));
    await bruker.keyboard("{ArrowDown}{ArrowDown}");
    await bruker.type(screen.getByRole("combobox"), "a");
    expect(screen.getAllByRole("option")[0]!.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("option", { name: /3 flere/ })).toBeTruthy();
  });

  it("Esc lukker via onApenEndre", async () => {
    const bruker = userEvent.setup();
    const onApenEndre = vi.fn();
    render(<Side onApenEndre={onApenEndre} />);
    await bruker.keyboard("{Escape}");
    expect(onApenEndre.mock.calls[0]?.[0]).toBe(false);
  });
});

describe("mus og lukking", () => {
  it("har en synlig lukkeknapp (Esc finnes ikke på mobil)", async () => {
    const bruker = userEvent.setup();
    const onApenEndre = vi.fn();
    render(<Side onApenEndre={onApenEndre} />);
    await bruker.click(screen.getByRole("button", { name: "Lukk søk" }));
    expect(onApenEndre.mock.calls[0]?.[0]).toBe(false);
  });

  it("klikk på en rad åpner den via verten, og lar ikke nettleseren navigere selv", async () => {
    const bruker = userEvent.setup();
    const onVelg = vi.fn();
    render(<Side grupper={[KUNDER]} onVelg={onVelg} />);
    const lenke = screen.getByRole("option", { name: /Solvik/ });
    expect(lenke.getAttribute("href")).toBe("/kunde:1");
    const ev = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
    lenke.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
    expect(onVelg).toHaveBeenCalledWith(expect.objectContaining({ id: "kunde:1" }), { nyFane: false });
    await bruker.keyboard("{Escape}");
  });

  it("⌘-klikk melder nyFane til verten og stopper nettleserens egen åpning (ellers to faner)", () => {
    const onVelg = vi.fn();
    render(<Side grupper={[KUNDER]} onVelg={onVelg} />);
    const ev = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, metaKey: true });
    screen.getByRole("option", { name: /Nordvik/ }).dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
    expect(onVelg).toHaveBeenCalledWith(expect.objectContaining({ id: "kunde:0" }), { nyFane: true });
  });

  it("eksterne rader åpnes i ny fane med noopener", () => {
    render(<Side grupper={[{ id: "a", tittel: "Avtaler", rader: [rad("avtale:1", "Driftsavtale 2027", { ekstern: true, ikon: "avtale" })] }]} />);
    const l = screen.getByRole("option");
    expect(l.getAttribute("target")).toBe("_blank");
    expect(l.getAttribute("rel")).toContain("noopener");
  });

  it("tekstfeltet melder hver endring til verten", async () => {
    const bruker = userEvent.setup();
    const ved = vi.fn();
    render(<Side ved={ved} />);
    await bruker.type(screen.getByRole("combobox"), "ab");
    expect(ved.mock.calls.map((c) => c[0])).toEqual(["a", "ab"]);
  });
});

describe("snarveien ⌘K / Ctrl+K", () => {
  const taster = (o: Partial<KeyboardEvent> & { key: string }) => ({ metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, ...o });
  it.each([
    [taster({ key: "k", metaKey: true }), true],
    [taster({ key: "K", ctrlKey: true }), true],
    [taster({ key: "k" }), false],
    [taster({ key: "k", metaKey: true, shiftKey: true }), false],
    [taster({ key: "k", ctrlKey: true, altKey: true }), false],
    [taster({ key: "j", metaKey: true }), false],
  ])("erPalettSnarvei %#", (ev, forventet) => {
    expect(erPalettSnarvei(ev as KeyboardEvent)).toBe(forventet);
  });

  it("hooken slår paletten av og på, også med fokus i et felt, og stopper ikke andre taster", async () => {
    const bruker = userEvent.setup();
    const toggle = vi.fn();
    function Verten() {
      usePalettSnarvei(toggle);
      return <input aria-label="et felt" />;
    }
    render(<Verten />);
    await bruker.click(screen.getByLabelText("et felt"));
    await bruker.keyboard("{Control>}k{/Control}");
    await bruker.keyboard("{Meta>}k{/Meta}");
    await bruker.keyboard("k");
    expect(toggle).toHaveBeenCalledTimes(2);
  });

  it("flatListe: tomme grupper hoppes over og utvidelse viser alle", () => {
    expect(flatListe([{ id: "x", tittel: "X", rader: [] }, APPER], new Set())).toHaveLength(PALETT_TAK + 1);
    expect(flatListe([APPER], new Set(["apper"]))).toHaveLength(8);
  });
});
