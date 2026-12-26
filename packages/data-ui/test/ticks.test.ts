// Ported from regnskapsanalyse test/metrics.test.ts: the tick functions moved here with the components (ADR 0001).
import { describe, expect, it } from "vitest";
import { axisTicks, balanceTicks } from "../src/ticks";

const kr = (n: number) => n * 100;

describe("balanceTicks", () => {
  it("leaves 0 out when every value sits well above it", () => {
    const ticks = balanceTicks([kr(713_000), kr(1_097_000), kr(940_000)]);
    expect(ticks[0]).toBeGreaterThan(0);
    expect(ticks[0]).toBeLessThanOrEqual(kr(713_000));
    expect(ticks.at(-1)).toBeGreaterThanOrEqual(kr(1_097_000));
    expect(ticks.length).toBeGreaterThanOrEqual(3);
    expect(ticks.length).toBeLessThanOrEqual(6);
    expect(ticks).toEqual([kr(600_000), kr(800_000), kr(1_000_000), kr(1_200_000)]);
  });

  it("falls back to axisTicks when 0 is near the data or crossed", () => {
    expect(balanceTicks([kr(20_000), kr(50_000)])).toEqual(axisTicks([kr(20_000), kr(50_000)]));
    expect(balanceTicks([kr(-5_000), kr(50_000)])).toEqual(axisTicks([kr(-5_000), kr(50_000)]));
    expect(balanceTicks([])).toEqual(axisTicks([]));
  });

  it("handles a flat balance", () => {
    const ticks = balanceTicks([kr(500_000), kr(500_000)]);
    expect(ticks[0]).toBeLessThanOrEqual(kr(500_000));
    expect(ticks.at(-1)).toBeGreaterThanOrEqual(kr(500_000));
    expect(ticks.length).toBeGreaterThanOrEqual(2);
  });
});

describe("axisTicks", () => {
  it("starts at 0, or below it for negative values, in round steps covering the max", () => {
    expect(axisTicks([kr(50_000), kr(40_000)])).toEqual([0, kr(20_000), kr(40_000), kr(60_000)]);
    expect(axisTicks([kr(13_200), kr(-4_000)])).toEqual([kr(-10_000), 0, kr(10_000), kr(20_000)]);
  });

  it("stays at most 4 ticks when values cross below zero", () => {
    const ticks = axisTicks([-30_000_00, 150_000_00]);
    expect(ticks.length).toBeLessThanOrEqual(4);
    expect(ticks).toContain(0);
    expect(ticks[0]!).toBeLessThanOrEqual(kr(-30_000));
    expect(ticks.at(-1)!).toBeGreaterThanOrEqual(kr(150_000));
  });

  it("covers a mixed span that used to produce five 50K steps", () => {
    const ticks = axisTicks([-1, kr(149_999.99)]);
    expect(ticks.length).toBeLessThanOrEqual(4);
    expect(ticks).toContain(0);
    expect(ticks[0]!).toBeLessThanOrEqual(-1);
    expect(ticks.at(-1)!).toBeGreaterThanOrEqual(kr(149_999.99));
  });

  it("never exceeds 4 ticks for random min/max pairs, always includes 0 and covers the span", () => {
    for (let i = 0; i < 1_000; i++) {
      const a = Math.floor(Math.random() * 200_000_000) - 100_000_000;
      const b = Math.floor(Math.random() * 200_000_000) - 100_000_000;
      const ticks = axisTicks([a, b]);
      expect(ticks.length).toBeLessThanOrEqual(4);
      expect(ticks).toContain(0);
      expect(ticks[0]!).toBeLessThanOrEqual(Math.min(0, a, b));
      expect(ticks.at(-1)!).toBeGreaterThanOrEqual(Math.max(0, a, b));
    }
  });
});
