import { describe, expect, it } from "vitest";
import { CoverageMask } from "./mask";

describe("CoverageMask", () => {
  it("starts closed and reports no coverage", () => {
    const mask = new CoverageMask();
    expect(mask.open(0.5, 0.5)).toBe(false);
    expect(mask.coverage()).toBe(0);
  });

  it("opens a circular patch and records its samples", () => {
    const mask = new CoverageMask();
    mask.markDisk(480, 750, 70, 960, 1500);
    expect(mask.open(0.5, 0.5)).toBe(true);
    expect(mask.open(0.02, 0.02)).toBe(false);
    expect(mask.coverage()).toBeGreaterThan(0);
    expect(mask.coverage()).toBeLessThan(0.1);
  });

  it("reaches full coverage when the whole page is opened", () => {
    const mask = new CoverageMask();
    mask.markDisk(480, 750, 1200, 960, 1500);
    expect(mask.coverage()).toBe(1);
  });

  it("is monotonic, so more wiping never lowers coverage", () => {
    const mask = new CoverageMask();
    mask.markDisk(240, 500, 200, 960, 1500);
    const first = mask.coverage();
    mask.markDisk(700, 900, 260, 960, 1500);
    const second = mask.coverage();
    expect(second).toBeGreaterThanOrEqual(first);
  });

  it("can be cleared for a fresh page", () => {
    const mask = new CoverageMask();
    mask.markDisk(480, 750, 500, 960, 1500);
    mask.clear();
    expect(mask.coverage()).toBe(0);
  });
});
