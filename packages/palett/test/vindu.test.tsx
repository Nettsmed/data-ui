// Det pakken gjør selv i stedet for et dialogbibliotek: vinduet, fokus, Esc, klikk utenfor, ikoner, tak og tekster.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Palett, likeIder, usePalettSnarvei } from "../src";
import type { PalettGruppe, PalettProps } from "../src";

afterEach(cleanup);
const G: PalettGruppe[] = [{ id: "g", tittel: "Sider", rader: Array.from({ length: 4 }, (_, i) => ({ id: `s${i}`, tittel: `Side ${i}`, href: `/${i}`, ikon: "side" })) }];
const vis = (p: Partial<PalettProps> = {}) => {
  const fn = { onApenEndre: vi.fn(), onVelg: vi.fn() };
  const el = (q: Partial<PalettProps>) => <Palett apen sporring="" onSporringEndre={() => {}} grupper={G} {...fn} {...p} {...q} />;
  const r = render(el({}));
  return { ...fn, endre: (q: Partial<PalettProps>) => r.rerender(el(q)) };
};

describe("vinduet", () => {
  it("fokus går til feltet, og tilbake til det som hadde det når paletten lukkes", () => {
    render(<button>Åpne</button>);
    const knapp = screen.getByText("Åpne");
    knapp.focus();
    const p = vis();
    expect(document.activeElement).toBe(screen.getByRole("combobox"));
    p.endre({ apen: false });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(knapp);
  });
  it("tegnes i <body>, så den virker også når den er satt inn i en skjult topplinje", () => {
    render(<div style={{ display: "none" }}><Palett apen sporring="" onSporringEndre={() => {}} onApenEndre={() => {}} grupper={G} onVelg={() => {}} /></div>);
    expect(screen.getByRole("dialog").parentElement).toBe(document.body);
  });
  it("Esc lukker bare paletten: siden under ser ikke tasten", () => {
    const under = vi.fn();
    document.addEventListener("keydown", under);
    const p = vis();
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "Escape" });
    document.removeEventListener("keydown", under);
    expect(p.onApenEndre).toHaveBeenCalledWith(false);
    expect(under).not.toHaveBeenCalled();
  });
  // Appene stopper enkelttastene sine med `closest("[role='dialog']")`. Den ser bare et skrevet attributt; `getByRole` ser også rollen `<dialog>` har fra før.
  it.each([
    ["feltet", () => screen.getByRole("combobox")],
    ["lukkeknappen", () => screen.getByRole("button", { name: "Lukk søk" })],
    ["selve vinduet", () => screen.getByRole("dialog")],
  ])("en tast trykket i %s kjennes igjen som trykket i en dialog", (_, sted) => {
    vis();
    expect(sted().closest("[role='dialog']")).toBe(screen.getByRole("dialog"));
  });
  it("Esc under IME-sammensetning lukker ikke", () => {
    const p = vis();
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "Escape", isComposing: true });
    expect(p.onApenEndre).not.toHaveBeenCalled();
  });
  it("trykk utenfor lukker, trykk i panelet gjør det ikke", () => {
    const p = vis();
    fireEvent.mouseDown(screen.getByRole("status"));
    expect(p.onApenEndre).not.toHaveBeenCalled();
    fireEvent.mouseDown(screen.getByRole("dialog"));
    expect(p.onApenEndre).toHaveBeenCalledWith(false);
  });
  it("et trykk i lista tar ikke fokus fra feltet", () => {
    vis();
    expect(fireEvent.mouseDown(screen.getAllByRole("option")[0]!)).toBe(false);
  });
  it("Enter på lukkeknappen åpner ikke den markerte raden", () => {
    const p = vis();
    fireEvent.keyDown(screen.getByRole("button", { name: "Lukk søk" }), { key: "Enter" });
    expect(p.onVelg).not.toHaveBeenCalled();
  });
  it("åpnes den på nytt, starter markeringen forfra", () => {
    const p = vis();
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "End" });
    p.endre({ apen: false });
    p.endre({ apen: true });
    expect(screen.getAllByRole("option")[0]!.getAttribute("aria-selected")).toBe("true");
  });
});

describe("det appen styrer", () => {
  it("midtklikk er ny fane, høyreklikk er nettleserens", () => {
    const p = vis();
    const rad = screen.getAllByRole("option")[0]!;
    fireEvent(rad, new MouseEvent("auxclick", { bubbles: true, cancelable: true, button: 2 }));
    expect(p.onVelg).not.toHaveBeenCalled();
    fireEvent(rad, new MouseEvent("auxclick", { bubbles: true, cancelable: true, button: 1 }));
    expect(p.onVelg).toHaveBeenCalledWith(G[0]!.rader[0], { nyFane: true });
  });
  it("tegner ikonet appen gir, og ingen plass uten", () => {
    const p = vis({ ikon: (r) => <i>{r.ikon}</i> });
    expect(document.querySelectorAll(".palett-ikon")).toHaveLength(4);
    p.endre({ ikon: undefined });
    expect(document.querySelectorAll(".palett-ikon")).toHaveLength(0);
  });
  it("tak og tekster kan byttes", () => {
    vis({ tak: 2, tekster: { flere: (n) => `${n} flere i sider`, plassholder: "Finn …" } });
    expect(screen.getByRole("option", { name: /2 flere i sider/ })).toBeTruthy();
    expect(screen.getByPlaceholderText("Finn …")).toBeTruthy();
  });
  it("likeIder finner id-er som går igjen på tvers av grupper", () => {
    expect(likeIder(G)).toEqual([]);
    expect(likeIder([...G, { id: "h", tittel: "H", rader: [G[0]!.rader[1]!] }])).toEqual(["s1"]);
  });
  it("snarveien har unntak: ⌘K i en teksteditor er editorens egen", () => {
    const veksle = vi.fn();
    const Vert = () => {
      usePalettSnarvei(veksle, (m) => m.closest(".editor") !== null);
      return <><div className="editor"><textarea aria-label="tekst" /></div><input aria-label="felt" /></>;
    };
    render(<Vert />);
    expect(fireEvent.keyDown(screen.getByLabelText("tekst"), { key: "k", metaKey: true })).toBe(true);
    expect(veksle).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByLabelText("felt"), { key: "k", metaKey: true });
    expect(veksle).toHaveBeenCalledTimes(1);
  });
});
