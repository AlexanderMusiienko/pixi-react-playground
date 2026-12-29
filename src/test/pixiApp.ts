// Registers PixiJS 3D, as startGame does, so the main scene's cube can draw
import "@pixi/3d";
import { Application, Assets } from "pixi.js";

import { assets } from "@/game/assets.ts";

/**
 * A real Pixi Application for integration tests: a WebGL canvas on the
 * test page, with the game's assets loaded, like startGame makes (minus the
 * platform and devtools parts). Call `app.destroy(true)` when done.
 */
export async function createTestApp(width = 1280, height = 720) {
  const app = new Application();
  await app.init({ width, height, preference: "webgl", antialias: false });
  document.body.appendChild(app.canvas);
  await Assets.load([...assets]);
  return app;
}

/** Waits for `count` frames to be drawn */
export function nextFrames(count = 3) {
  return new Promise<void>((resolve) => {
    let left = count;
    const step = () => (--left <= 0 ? resolve() : requestAnimationFrame(step));
    requestAnimationFrame(step);
  });
}

/**
 * Sends a real DOM pointer event to the canvas at (x, y), in canvas pixels.
 * Pixi's EventSystem turns it into the same federated events a mouse
 * would, hit testing included.
 */
export function pointer(
  app: Application,
  type: "pointermove" | "pointerdown" | "pointerup",
  x: number,
  y: number,
) {
  const box = app.canvas.getBoundingClientRect();
  app.canvas.dispatchEvent(
    new PointerEvent(type, {
      clientX: box.left + x,
      clientY: box.top + y,
      pointerId: 1,
      pointerType: "mouse",
      isPrimary: true,
      button: 0,
      buttons: type === "pointerup" ? 0 : 1,
      bubbles: true,
    }),
  );
}
