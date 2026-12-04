import { describe, expect, it } from "vitest";
import { axis, kr, monthLong, monthShort, percent, period, signed, signedRatio } from "../src/format";

describe("format (amounts are øre)", () => {
  it("writes kroner with a no-break space and never «−0»", () => {
    expect(kr(125_000_000)).toBe("1\u00A0250\u00A0000\u00A0kr");
    expect(kr(-10)).toBe("0\u00A0kr");
  });
  it("signs changes with + and the real minus sign", () => {
    expect(signed(4_420_000)).toBe("+44\u00A0200");
    expect(signed(-840_000)).toBe("\u22128\u00A0400");
    expect(percent(0.094)).toBe("+9,4\u00A0%");
    expect(percent(null)).toBe("—");
    expect(signedRatio(-0.08)).toBe("\u22120,08");
  });
  it("labels axes and months", () => {
    expect(axis(15_000_000)).toBe("150k");
    expect(axis(120_000_000)).toBe("1,2\u00A0mill");
    expect(monthShort("2026-10")).toBe("okt.");
    expect(monthLong("2026-10")).toBe("oktober 2026");
    expect(period("2025-12", "2026-11")).toBe("des. 2025–nov. 2026");
  });
});
