// De sju valgene Utsikt trenger før den kan bytte til pakken (AR-2168). Hver punkt har egen test; uten prop står dagens oppførsel.
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Palett, elementNokkel } from "../src";
import type { PalettElement, PalettGruppe, PalettRad } from "../src";

afterEach(cleanup);

const rad = (id: string, tittel: string, ekstra: Partial<PalettRad> = {}): PalettRad => ({ id, tittel, href: `/${id}`, ...ekstra });
const gr = (id: string, ...rader: PalettRad[]): PalettGruppe => ({ id, tittel: id, rader });
const NY = rad("ny:1", "Ny oppgave: «x»", { skriver: true, modEnter: "ny oppgave" });
const NETT = rad("prosjekt:1", "Nettside");
const DRIFT = rad("prosjekt:2", "Drift");

function side(p: Partial<Parameters<typeof Palett>[0]> & { grupper?: readonly PalettGruppe[] } = {}) {
  const onVelg = vi.fn();
  const grupper = p.grupper ?? [gr("ny-oppgave", NY), gr("prosjekter", NETT, DRIFT)];
  render(
    <Palett
      apen
      onApenEndre={() => {}}
      sporring="x"
      onSporringEndre={() => {}}
      grupper={grupper}
      onVelg={onVelg}
      {...p}
    />,
  );
  return { onVelg, felt: () => screen.getByRole("combobox") };
}

describe("1. startMarkert: appen velger markert rad for nytt svar", () => {
  it("uten prop er første treff markert (som før), også en rad som skriver", () => {
    side();
    expect(screen.getByRole("option", { name: /Ny oppgave/ }).getAttribute("aria-selected")).toBe("true");
  });

  it("null: ingenting er markert, og Enter velger ikke skrivende rad appen ikke ba om", () => {
    const { onVelg } = side({
      startMarkert: () => null,
    });
    expect(document.querySelector('[role="option"][aria-selected="true"]')).toBeNull();
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "Enter" });
    expect(onVelg).not.toHaveBeenCalled();
  });

  it("appen kan merke en annen rad; en flyttet markering står når svaret endres", () => {
    const startMarkert = (elementer: readonly PalettElement[]) => {
      const nett = elementer.find((e) => e.art === "rad" && e.rad.id === "prosjekt:1");
      return nett ? elementNokkel(nett) : null;
    };
    const onVelg = vi.fn();
    const { rerender } = render(
      <Palett apen onApenEndre={() => {}} sporring="x" onSporringEndre={() => {}} grupper={[gr("ny-oppgave", NY), gr("prosjekter", NETT)]} onVelg={onVelg} startMarkert={startMarkert} />,
    );
    expect(screen.getByRole("option", { name: /Nettside/ }).getAttribute("aria-selected")).toBe("true");
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "ArrowDown" });
    expect(screen.getByRole("option", { name: /Ny oppgave/ }).getAttribute("aria-selected")).toBe("true");
    rerender(
      <Palett apen onApenEndre={() => {}} sporring="x" onSporringEndre={() => {}} grupper={[gr("ny-oppgave", NY), gr("prosjekter", NETT, DRIFT)]} onVelg={onVelg} startMarkert={startMarkert} />,
    );
    expect(screen.getByRole("option", { name: /Ny oppgave/ }).getAttribute("aria-selected")).toBe("true");
  });
});

describe("2. radMeny: høyreklikk og langt trykk inne i dialogen", () => {
  it("åpner menyen inne i dialogen, taster når ikke paletten, og fokus tilbake til feltet ved lukk", () => {
    side({
      radMeny: (r) => <button type="button">Kopier {r.tittel}</button>,
    });
    const dialog = screen.getByRole("dialog");
    const radEl = screen.getByRole("option", { name: /Nettside/ });
    fireEvent.contextMenu(radEl, { clientX: 40, clientY: 80 });
    const meny = within(dialog).getByRole("menu");
    expect(meny.textContent).toContain("Kopier Nettside");
    expect(dialog.contains(meny)).toBe(true);

    const forste = screen.getByRole("option", { name: /Ny oppgave/ });
    fireEvent.keyDown(meny, { key: "ArrowDown" });
    expect(forste.getAttribute("aria-selected")).toBe("true");

    fireEvent.keyDown(meny, { key: "Escape" });
    expect(within(dialog).queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("combobox"));
  });

  it("langt trykk (touch) åpner samme meny inne i dialogen", () => {
    side({
      radMeny: (r) => <button type="button">Kopier {r.tittel}</button>,
    });
    const dialog = screen.getByRole("dialog");
    const radEl = screen.getByRole("option", { name: /Nettside/ });
    const timeouts: Array<{ cb: () => void; ms: number }> = [];
    const orig = window.setTimeout;
    vi.spyOn(window, "setTimeout").mockImplementation(((cb: TimerHandler, ms?: number) => {
      if (typeof cb === "function" && ms === 500) {
        timeouts.push({ cb: cb as () => void, ms });
        return 1 as unknown as ReturnType<typeof setTimeout>;
      }
      return orig(cb, ms);
    }) as typeof setTimeout);
    fireEvent.touchStart(radEl, { touches: [{ identifier: 0, clientX: 12, clientY: 20, target: radEl }] });
    expect(timeouts).toHaveLength(1);
    act(() => { timeouts[0]!.cb(); });
    expect(within(dialog).getByRole("menu").textContent).toContain("Kopier Nettside");
    vi.restoreAllMocks();
  });
});

describe("3. radInnhold: appen tegner raden, pakken beholder roller", () => {
  it("viser appens innhold og beholder option-rollen og markering", () => {
    side({
      grupper: [gr("oppgaver", rad("oppgave:1", "Skriv tekster"))],
      radInnhold: (r) => (
        <>
          <span>{r.tittel}</span>
          <span>TSK-1</span>
        </>
      ),
    });
    const o = screen.getByRole("option");
    expect(o.getAttribute("aria-selected")).toBe("true");
    expect(o.textContent).toContain("TSK-1");
    expect(o.textContent).toContain("Skriv tekster");
  });
});

describe("4. fotHint: hint fra markert rad", () => {
  it("viser appens hint for den markerte raden", () => {
    side({
      fotHint: (r) => (r ? `Enter åpner ${r.tittel}` : "ingen"),
    });
    expect(screen.getByText("Enter åpner Ny oppgave: «x»")).toBeTruthy();
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "ArrowDown" });
    expect(screen.getByText("Enter åpner Nettside")).toBeTruthy();
  });
});

describe("5. onTast: appen kan ta Tab", () => {
  it("når onTast returnerer true, kjører ikke palettens egen Enter-logikk", () => {
    const onVelg = vi.fn();
    const onTast = vi.fn((ev: { key: string; preventDefault: () => void }) => {
      if (ev.key === "Tab") {
        ev.preventDefault();
        return true;
      }
    });
    render(
      <Palett apen onApenEndre={() => {}} sporring="x" onSporringEndre={() => {}} grupper={[gr("prosjekter", NETT)]} onVelg={onVelg} onTast={onTast} />,
    );
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "Tab" });
    expect(onTast).toHaveBeenCalled();
    expect(onVelg).not.toHaveBeenCalled();
  });
});

describe("6. vindusnavn skilt fra mobiloverskrift", () => {
  it("aria-label bruker vindusnavn, synlig tittel bruker tittel", () => {
    side({
      tekster: { tittel: "Søk", vindusnavn: "Søk i Utsikt" },
    });
    expect(screen.getByRole("dialog").getAttribute("aria-label")).toBe("Søk i Utsikt");
    expect(document.querySelector(".palett-tittel")?.textContent).toBe("Søk");
  });

  it("uten vindusnavn er aria-label fortsatt tittel (som før)", () => {
    side({ tekster: { tittel: "Søk i appen" } });
    expect(screen.getByRole("dialog").getAttribute("aria-label")).toBe("Søk i appen");
  });
});

describe("7. telefonBredde", () => {
  it("setter data-telefon ut fra matchMedia med valgt bredde", () => {
    const listeners: Array<() => void> = [];
    const mql = {
      matches: true,
      media: "",
      addEventListener: (_: string, fn: () => void) => listeners.push(fn),
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => true,
      onchange: null,
    };
    const spy = vi.spyOn(window, "matchMedia").mockImplementation((query) => {
      mql.media = query;
      return mql as unknown as MediaQueryList;
    });
    side({ telefonBredde: 960 });
    expect(spy).toHaveBeenCalledWith("(max-width: 959.98px)");
    expect(screen.getByRole("dialog").hasAttribute("data-telefon")).toBe(true);
    spy.mockRestore();
  });
});
