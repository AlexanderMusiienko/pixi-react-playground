import { Container } from "pixi.js";
import { describe, expect, it } from "vitest";

import { GAME_CONFIG } from "@/game/config.ts";
import { chooseGridColumns, fitBoxToScreen, gridBox } from "@/game/layout.ts";

// The "Masks, filters, blend modes" tab: five 440 x 390 panels
const cell = { width: 440, height: 390, gap: 24 };

describe("gridBox", () => {
  it("adds the gaps between cells, not around them", () => {
    // 5 cells in 3 columns: 3 across, 2 rows down
    expect(gridBox(5, 3, cell)).toEqual({
      x: 0,
      y: 0,
      width: 3 * 440 + 2 * 24,
      height: 2 * 390 + 24,
    });
  });
});

describe("chooseGridColumns", () => {
  it.each([
    { screen: "1920 x 1080 monitor", width: 1920, height: 1080, columns: 3 },
    { screen: "390 x 844 phone", width: 390, height: 844, columns: 2 },
    { screen: "very wide strip", width: 5000, height: 500, columns: 5 },
    { screen: "very tall strip", width: 300, height: 3000, columns: 1 },
  ])("picks $columns on a $screen", ({ width, height, columns }) => {
    expect(chooseGridColumns(5, cell, width, height)).toBe(columns);
  });

  it("puts a single panel in a single column", () => {
    expect(chooseGridColumns(1, cell, 1920, 1080)).toBe(1);
  });
});

describe("fitBoxToScreen", () => {
  const box = { x: 0, y: 0, width: 400, height: 200 };
  const margin = GAME_CONFIG.margin;

  it("centres the box and never grows it past its real size", () => {
    const scene = new Container();
    fitBoxToScreen(scene, box, 2000, 1000);

    expect(scene.scale.x).toBe(1);
    expect(scene.pivot.x).toBe(200);
    expect(scene.pivot.y).toBe(100);
    expect(scene.x).toBe(1000);
    expect(scene.y).toBe(500);
  });

  it("shrinks the box (plus its margin) to fit a small screen", () => {
    const scene = new Container();
    fitBoxToScreen(scene, box, 200, 1000);

    expect(scene.scale.x).toBeCloseTo(200 / (400 + margin * 2));
    // The same scale both ways, so nothing is stretched
    expect(scene.scale.y).toBe(scene.scale.x);
  });
});
