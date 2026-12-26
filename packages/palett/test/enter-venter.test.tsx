// Enter før tjeneren har svart, og Ctrl+K på en Mac: to ting Kirkepakkas egen ⌘K hadde først.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Palett, usePalettSnarvei } from "../src";
import type { PalettGruppe, PalettProps } from "../src";

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const gruppe = (...rader: PalettGruppe["rader"]): PalettGruppe[] => [{ id: "g", tittel: "Treff", rader }];
const OLA = { id: "ola", tittel: "Gammelt treff", href: "/ola" };
const NY = { id: "ny", tittel: "Nytt treff", href: "/ny" };
const enter = () => fireEvent.keyDown(screen.getByRole("combobox"), { key: "Enter" });

function oppsett(start: Partial<PalettProps>) {
  const onVelg = vi.fn();
  const el = (p: Partial<PalettProps>) => <Palett apen onApenEndre={() => {}} sporring="sommer" onSporringEndre={() => {}} grupper={[]} onVelg={onVelg} {...p} />;
  const { rerender } = render(el(start));
  return { onVelg, vis: (p: Partial<PalettProps>) => rerender(el(p)) };
}

describe("Enter før svaret", () => {
  it("tom liste: åpner første treff når det kommer, én gang", () => {
    const { onVelg, vis } = oppsett({ laster: true });
    enter();
    expect(onVelg).not.toHaveBeenCalled();
    vis({ grupper: gruppe(NY, OLA) });
    expect(onVelg.mock.calls).toEqual([[NY, { nyFane: false }]]);
    vis({ grupper: gruppe(OLA) });
    expect(onVelg).toHaveBeenCalledTimes(1);
  });

  it("foreldet: åpner aldri en rad fra forrige søk", () => {
    const { onVelg, vis } = oppsett({ laster: true, foreldet: true, grupper: gruppe(OLA) });
    enter();
    expect(onVelg).not.toHaveBeenCalled();
    vis({ grupper: gruppe(NY) });
    expect(onVelg.mock.calls).toEqual([[NY, { nyFane: false }]]);
  });

  it("uten foreldet virker radene som står med en gang", () => {
    const { onVelg } = oppsett({ laster: true, grupper: gruppe(OLA) });
    enter();
    expect(onVelg).toHaveBeenCalledWith(OLA, { nyFane: false });
  });

  it("en rad brukeren har markert åpnes med en gang, også når den er foreldet", () => {
    const { onVelg } = oppsett({ laster: true, foreldet: true, grupper: gruppe(OLA, NY) });
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "ArrowDown" });
    enter();
    expect(onVelg).toHaveBeenCalledWith(NY, { nyFane: false });
  });

  it.each([
    ["en rad som skriver", { grupper: gruppe({ ...NY, skriver: true }) }],
    ["søket feilet", { grupper: gruppe(OLA), feil: "Søket svarte ikke." }],
    ["ingen treff", { grupper: [] }],
    ["brukeren skrev videre", { grupper: gruppe(NY), sporring: "sommerfest" }],
  ])("åpner ingenting: %s", (_, svar) => {
    const { onVelg, vis } = oppsett({ laster: true });
    enter();
    vis(svar);
    expect(onVelg).not.toHaveBeenCalled();
  });

  it("skrev brukeren videre mens det lastet, gjelder ikke Enter lenger, heller ikke om teksten blir den samme igjen", () => {
    const { onVelg, vis } = oppsett({ laster: true });
    enter();
    vis({ laster: true, sporring: "sommerf" });
    vis({ laster: true });
    vis({ grupper: gruppe(NY) });
    expect(onVelg).not.toHaveBeenCalled();
  });
});

describe("Ctrl+K på en Mac", () => {
  const trykk = (platform: string, mal: string, tast: object) => {
    vi.spyOn(navigator, "platform", "get").mockReturnValue(platform);
    const veksle = vi.fn();
    const App = () => { usePalettSnarvei(veksle); return <><input aria-label="felt" /><button>knapp</button></>; };
    render(<App />);
    const gikkVidere = fireEvent.keyDown(mal === "felt" ? screen.getByLabelText("felt") : screen.getByRole("button"), { key: "k", ...tast });
    return { apnet: veksle.mock.calls.length === 1, gikkVidere };
  };
  it.each([
    ["Mac, Ctrl+K i felt: feltets egen", "MacIntel", "felt", { ctrlKey: true }, false],
    ["Mac, ⌘K i felt", "MacIntel", "felt", { metaKey: true }, true],
    ["Mac, Ctrl+K utenfor felt", "MacIntel", "knapp", { ctrlKey: true }, true],
    ["Windows, Ctrl+K i felt", "Win32", "felt", { ctrlKey: true }, true],
  ])("%s", (_, platform, mal, tast, apner) => {
    expect(trykk(platform, mal, tast)).toEqual({ apnet: apner, gikkVidere: !apner });
  });
});
