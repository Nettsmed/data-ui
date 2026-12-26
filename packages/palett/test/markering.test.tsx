// en markering brukeren har flyttet følger raden når nye svar kommer. Forsvinner raden, havner markeringen aldri på en rad som skriver noe (`skriver`). Uten flytting er første treff markert, som før.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Palett } from "../src";
import type { PalettGruppe, PalettRad } from "../src";

afterEach(cleanup);

const rad = (id: string, tittel: string, ekstra: Partial<PalettRad> = {}): PalettRad => ({ id, tittel, href: `/${id}`, ...ekstra });
const gr = (id: string, ...rader: PalettRad[]): PalettGruppe => ({ id, tittel: id, rader });
const NETT = rad("prosjekt:1", "Nettside");
const DRIFT = rad("prosjekt:2", "Drift");
const NY = rad("ny:1", "Ny oppgave: «x»", { skriver: true, modEnter: "ny oppgave" });
const START = [gr("prosjekter", NETT, DRIFT)];

function oppsett(grupper: readonly PalettGruppe[] = START) {
  const onVelg = vi.fn();
  const side = (g: readonly PalettGruppe[], q = "x") => <Palett apen onApenEndre={() => {}} sporring={q} onSporringEndre={() => {}} grupper={g} onVelg={onVelg} />;
  const { rerender } = render(side(grupper));
  const felt = screen.getByRole("combobox");
  return {
    nytt: (g: readonly PalettGruppe[], q?: string) => rerender(side(g, q)),
    tast: (key: string) => fireEvent.keyDown(felt, { key }),
    valgt: () => document.querySelector('[role="option"][aria-selected="true"]')?.textContent ?? null,
    aktiv: () => felt.getAttribute("aria-activedescendant"),
    apnet: () => onVelg.mock.calls.map((c) => c[0].id as string),
  };
}

describe("markeringen brukeren har flyttet", () => {
  it("følger raden når en gruppe settes inn over den", () => {
    const p = oppsett();
    p.tast("ArrowDown");
    p.nytt([gr("ny-oppgave", NY), ...START]);
    expect(p.valgt()).toContain("Drift");
    expect(document.getElementById(p.aktiv()!)?.textContent).toContain("Drift");
    p.tast("Enter");
    expect(p.apnet()).toEqual(["prosjekt:2"]);
  });

  it("følger raden når rader over den fjernes og listen ordnes om", () => {
    const p = oppsett([gr("kunder", rad("kunde:1", "Nordvik")), ...START]);
    p.tast("End");
    p.nytt([gr("prosjekter", DRIFT, NETT)]);
    expect(p.valgt()).toContain("Drift");
  });

  it("følger raden musepekeren valgte", () => {
    const p = oppsett();
    fireEvent.pointerMove(screen.getByRole("option", { name: /Drift/ }));
    p.nytt([gr("ny-oppgave", NY), ...START]);
    expect(p.valgt()).toContain("Drift");
  });

  it("følger raden «+ n flere» avdekket", () => {
    const mange = gr("apper", ...Array.from({ length: 8 }, (_, i) => rad(`app:${i}`, `App ${i}`)));
    const p = oppsett([mange]);
    p.tast("End");
    p.tast("Enter");
    expect(p.valgt()).toContain("App 5");
    p.nytt([gr("ny-oppgave", NY), mange]);
    expect(p.valgt()).toContain("App 5");
  });

  it("raden forsvinner: aldri på en rad som skriver, og den blir stående der ved neste svar", () => {
    const p = oppsett();
    p.tast("ArrowDown");
    p.nytt([gr("ny-oppgave", NY), gr("prosjekter", NETT)]);
    expect(p.valgt()).toContain("Nettside");
    p.nytt([gr("ny-oppgave", NY), gr("kunder", rad("kunde:1", "Nordvik")), gr("prosjekter", NETT)]);
    expect(p.valgt()).toContain("Nettside");
    p.tast("Enter");
    expect(p.apnet()).toEqual(["prosjekt:1"]);
  });

  it("raden forsvinner og bare rader som skriver står igjen: ingenting er markert, og Enter gjør ingenting", () => {
    const p = oppsett();
    p.tast("ArrowDown");
    p.nytt([gr("ny-oppgave", NY)]);
    expect(p.valgt()).toBeNull();
    expect(p.aktiv()).toBeNull();
    p.tast("Enter");
    expect(p.apnet()).toEqual([]);
    p.tast("ArrowUp");
    expect(p.valgt()).toContain("Ny oppgave");
  });
});

describe("uten flytting, og nytt søk", () => {
  it("første treff er markert, uansett hva som settes inn (som før)", () => {
    const p = oppsett();
    p.nytt([gr("ny-oppgave", NY), ...START]);
    expect(p.valgt()).toContain("Ny oppgave");
  });

  it("nytt søk glemmer markeringen, også når teksten senere blir den samme igjen", () => {
    const p = oppsett();
    p.tast("ArrowDown");
    p.nytt(START, "xy");
    expect(p.valgt()).toContain("Nettside");
    p.nytt(START, "x");
    expect(p.valgt()).toContain("Nettside");
  });
});
