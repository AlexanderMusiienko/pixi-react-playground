import type { Application, Container, Rectangle } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";

/** An area of a scene, in the scene's own coordinates */
type Box = Pick<Rectangle, "x" | "y" | "width" | "height">;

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
