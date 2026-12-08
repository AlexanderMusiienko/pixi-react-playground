import { Color, Container, Graphics } from "pixi.js";
import type { Application, Ticker } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";

const { columns, rows, cellSize, cellGap, hueSpeed, hueStep } =
  GAME_CONFIG.uiBasics.colorGrid;

/**
 * A grid of Graphics squares whose colours keep changing, in a rainbow wave
 * that runs diagonally across the grid. Its top-left corner is at (0, 0).
 */
export function createColorGrid(app: Application) {
  const grid = new Container();
  const cells: Graphics[] = [];

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      // Each square is drawn once, in white. Changing `tint` every frame is
      // much cheaper than clearing and redrawing the Graphics.
      const cell = new Graphics()
        .roundRect(0, 0, cellSize - cellGap, cellSize - cellGap, 4)
        .fill("#ffffff");

      cell.position.set(column * cellSize, row * cellSize);
      grid.addChild(cell);
      cells.push(cell);
    }
  }

  // One Color object reused for every cell, so no new objects are made each
  // frame. Color understands many formats; here hue/saturation/lightness.
  const color = new Color();
  let seconds = 0;

  const update = (ticker: Ticker) => {
    // A hidden container is still in the scene tree, and the ticker still
    // calls us, so skip the work while nobody can see it
    if (!grid.visible) return;

    // deltaMS is the real time since the last frame, in milliseconds
    seconds += ticker.deltaMS / 1000;

    cells.forEach((cell, i) => {
      const column = i % columns;
      const row = Math.floor(i / columns);
      // Cells on the same diagonal (same column + row) share a colour, and
      // the whole wave slides along as time passes
      const hue = (seconds * hueSpeed * 360 + (column + row) * hueStep) % 360;

      cell.tint = color.setValue({ h: hue, s: 75, l: 60 });
    });
  };

  app.ticker.add(update);
  // The ticker outlives the grid, so unhook when the grid is destroyed
  grid.once("destroyed", () => app.ticker?.remove(update));

  return grid;
}
