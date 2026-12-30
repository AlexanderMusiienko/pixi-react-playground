import type { Application, Container, Rectangle } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";
import type { Panel } from "@/game/elements/panel.ts";

/** An area of a scene, in the scene's own coordinates */
type Box = Pick<Rectangle, "x" | "y" | "width" | "height">;

/** A rectangle on screen, in screen pixels */
export type Area = { x: number; y: number; width: number; height: number };

/**
 * Where an item hangs inside an area (see anchorTo): which edges, plus an
 * offset in design pixels (it is scaled with the item)
 */
export type Anchor = {
  h: "left" | "center" | "right";
  v: "top" | "center" | "bottom";
  x: number;
  y: number;
};

/**
 * Centres the `box` area of `scene` on a screen of `width` x `height`, and
 * shrinks the scene if the box (plus a margin) doesn't fit. It never grows
 * past its real size.
 *
 * Use this when the scene's size is known up front. Measured bounds would
 * change as things move or appear, and make the layout jump around.
 */
export function fitBoxToScreen(
  scene: Container,
  box: Box,
  width: number,
  height: number,
) {
  const margin = GAME_CONFIG.margin;

  // The pivot is the point of the scene that lands on `scene.position`
  scene.pivot.set(box.x + box.width / 2, box.y + box.height / 2);
  scene.position.set(width / 2, height / 2);
  scene.scale.set(
    Math.min(
      1,
      width / (box.width + margin * 2),
      height / (box.height + margin * 2),
    ),
  );
}

/**
 * Centres `content` on a screen of `width` x `height`, and shrinks `scene`
 * if the content doesn't fit (it never grows past its real size).
 *
 * `content` is the part of the scene to measure: the scene itself, or a
 * child container that holds what matters. Leaving something out of it (like
 * the cube behind the main scene) stops it from pushing the layout around.
 * `content` is measured in its own coordinates, so it should sit at (0, 0)
 * in the scene with no pivot of its own.
 */
export function fitToScreen(
  scene: Container,
  content: Container,
  width: number,
  height: number,
) {
  // Bounds are measured each time, so the layout follows the content as it
  // changes (for example when a grid of bunnies appears)
  fitBoxToScreen(scene, content.getLocalBounds(), width, height);
}

/**
 * Calls `layout` now and again every time the canvas changes size, until
 * `scene` is destroyed.
 *
 * The renderer outlives every scene, so a listener added to it must be
 * removed when the scene goes away. Otherwise the renderer would keep calling
 * `layout` on a destroyed scene (and keep the scene in memory) forever.
 */
export function followScreenSize(
  app: Application,
  scene: Container,
  layout: (width: number, height: number) => void,
) {
  layout(app.screen.width, app.screen.height);
  app.renderer.on("resize", layout);

  // When the whole app is destroyed, the renderer can already be gone, hence ?.
  scene.once("destroyed", () => app.renderer?.off("resize", layout));
}

/**
 * Lays `panels` out side by side on a wide screen and in a column on a tall
 * one (a phone held upright), whichever lets them be drawn bigger, then fits
 * them to the screen. Runs again on every resize, until `scene` is destroyed.
 */
export function followPanelLayout(
  app: Application,
  scene: Container,
  panels: Panel[],
  gap: number,
) {
  const gaps = gap * (panels.length - 1);
  const widths = panels.map((panel) => panel.panelWidth);
  const heights = panels.map((panel) => panel.panelHeight);
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

  const row = {
    x: 0,
    y: 0,
    width: sum(widths) + gaps,
    height: Math.max(...heights),
  };
  const column = {
    x: 0,
    y: 0,
    width: Math.max(...widths),
    height: sum(heights) + gaps,
  };

  followScreenSize(app, scene, (width, height) => {
    // Compare how much each arrangement would have to shrink to fit: the
    // one closer to the screen's shape shrinks less
    const fit = (box: Box) => Math.min(width / box.width, height / box.height);
    const inRow = fit(row) >= fit(column);
    const box = inRow ? row : column;

    // Each panel is centred across the row's height (or the column's width)
    let offset = 0;
    for (const panel of panels) {
      if (inRow) {
        panel.position.set(offset, (box.height - panel.panelHeight) / 2);
        offset += panel.panelWidth + gap;
      } else {
        panel.position.set((box.width - panel.panelWidth) / 2, offset);
        offset += panel.panelHeight + gap;
      }
    }

    fitBoxToScreen(scene, box, width, height);
  });
}

/** The size of one cell of a grid, and the space between cells */
type GridCell = { width: number; height: number; gap: number };

/** The area a grid of `count` cells takes up with this many `columns` */
export function gridBox(count: number, columns: number, cell: GridCell): Box {
  const rows = Math.ceil(count / columns);
  return {
    x: 0,
    y: 0,
    width: columns * cell.width + (columns - 1) * cell.gap,
    height: rows * cell.height + (rows - 1) * cell.gap,
  };
}

/**
 * How many columns let a grid of `count` cells be drawn biggest on a screen
 * of `width` x `height`: tries every count, from all in one row down to a
 * single column. On a tie the fewer columns win.
 */
export function chooseGridColumns(
  count: number,
  cell: GridCell,
  width: number,
  height: number,
): number {
  const fit = (box: Box) => Math.min(width / box.width, height / box.height);

  let columns = 1;
  for (let candidate = 2; candidate <= count; candidate++) {
    if (
      fit(gridBox(count, candidate, cell)) > fit(gridBox(count, columns, cell))
    ) {
      columns = candidate;
    }
  }
  return columns;
}

/**
 * Lays same-sized `panels` out in a grid with as many columns as let them
 * be drawn biggest (see chooseGridColumns), then fits them to the screen.
 * Runs again on every resize, until `scene` is destroyed.
 *
 * Use it instead of followPanelLayout when there are too many panels for a
 * single row or column to read well.
 */
export function followGridLayout(
  app: Application,
  scene: Container,
  panels: Panel[],
  gap: number,
) {
  // Every cell is as big as the biggest panel
  const cell = {
    width: Math.max(...panels.map((panel) => panel.panelWidth)),
    height: Math.max(...panels.map((panel) => panel.panelHeight)),
    gap,
  };

  followScreenSize(app, scene, (width, height) => {
    const columns = chooseGridColumns(panels.length, cell, width, height);

    panels.forEach((panel, i) => {
      const column = i % columns;
      const row = Math.floor(i / columns);
      // A last row that isn't full is centred under the rows above it
      const inRow = Math.min(columns, panels.length - row * columns);
      const shift = ((columns - inRow) * (cell.width + gap)) / 2;
      panel.position.set(
        shift +
          column * (cell.width + gap) +
          (cell.width - panel.panelWidth) / 2,
        row * (cell.height + gap) + (cell.height - panel.panelHeight) / 2,
      );
    });

    fitBoxToScreen(scene, gridBox(panels.length, columns, cell), width, height);
  });
}

/**
 * Places `item` inside `area`, hung on the edges `anchor` names. The item's
 * position must be its centre (all HUD items here are built that way).
 *
 * This is "edge-based anchoring": instead of "x = 1100", the item is "16 px
 * from the right edge". When the screen changes size, the edges move and the
 * item moves with them.
 */
export function anchorTo(
  item: Container,
  area: Area,
  anchor: Anchor,
  margin: number,
  uiScale: number,
) {
  // Half the item's size on screen, so its edge (not its centre) lands
  // `margin` away from the area's edge
  const bounds = item.getLocalBounds();
  const halfWidth = (bounds.width * uiScale) / 2;
  const halfHeight = (bounds.height * uiScale) / 2;

  const x =
    anchor.h === "left"
      ? area.x + margin + halfWidth
      : anchor.h === "right"
        ? area.x + area.width - margin - halfWidth
        : area.x + area.width / 2;
  const y =
    anchor.v === "top"
      ? area.y + margin + halfHeight
      : anchor.v === "bottom"
        ? area.y + area.height - margin - halfHeight
        : area.y + area.height / 2;

  item.scale.set(uiScale);
  item.position.set(x + anchor.x * uiScale, y + anchor.y * uiScale);
}
