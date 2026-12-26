// en rad med `modEnter` velges av ⌘/Ctrl + Enter uansett hva som er markert, og foten sier hva tasten gjør. Uten en slik rad er ⌘/Ctrl + Enter «ny fane» som før (kommandopalett.test.tsx).
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Palett } from "../src";
import type { PalettGruppe } from "../src";
import { modEnterRad } from "../src/modell";

afterEach(cleanup);

const G: PalettGruppe[] = [
  { id: "kunder", tittel: "Kunder", rader: [{ id: "kunde:1", tittel: "Nordvik", href: "/kunder/1" }] },
  { id: "ny", tittel: "Ny oppgave", rader: [{ id: "ny:1", tittel: "Ny oppgave: «x»", href: "#", modEnter: "ny oppgave" }] },
];

describe("modEnter", () => {
  it("modEnterRad gir første rad som ber om det, ellers ingenting", () => {
    expect(modEnterRad(G)?.id).toBe("ny:1");
    expect(modEnterRad([G[0]!])).toBeUndefined();
  });
  it("⌘+Enter og Ctrl+Enter velger raden mens en annen er markert; Enter alene åpner den markerte", () => {
    const velg = vi.fn();
    render(<Palett apen onApenEndre={() => {}} sporring="x" onSporringEndre={() => {}} grupper={G} onVelg={velg} />);
    const felt = screen.getByRole("combobox");
    fireEvent.keyDown(felt, { key: "Enter", metaKey: true });
    fireEvent.keyDown(felt, { key: "Enter", ctrlKey: true });
    expect(velg.mock.calls.map((c) => [c[0].id, c[1]])).toEqual([["ny:1", { nyFane: false }], ["ny:1", { nyFane: false }]]);
    fireEvent.keyDown(felt, { key: "Enter" });
    expect(velg.mock.calls[2]![0].id).toBe("kunde:1");
  });
  it("foten sier hva ⌘ Enter gjør", () => {
    render(<Palett apen onApenEndre={() => {}} sporring="x" onSporringEndre={() => {}} grupper={G} onVelg={() => {}} />);
    expect(screen.getByText(/ny oppgave$/, { selector: "span" })).toBeTruthy();
    expect(screen.queryByText(/ny fane/)).toBeNull();
  });
});
