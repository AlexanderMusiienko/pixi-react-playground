// Registers PixiJS 3D, so app.init loads its WebGL or WebGPU code. Keep this
// import here even if your 3D code moves to a lazily loaded file.
import "@pixi/3d";
// Registers the asset loader for sound files
import "@pixi/sound";
import { initDevtools } from "@pixi/devtools";
import { Application, Assets } from "pixi.js";

import { assets } from "@/game/assets.ts";
import { GAME_CONFIG } from "@/game/config.ts";
import { createMainScene } from "@/game/scenes/mainScene.ts";
import {
  gameReady,
  initPlatform,
  setLoadingProgress,
} from "@/services/platform.ts";
import type { GameEvents } from "@/shared/types.ts";

/**
 * Starts PixiJS inside `host` and builds the scene. The game knows nothing
 * about React: React only calls `startGame` and later the `destroy` function
 * it returns.
 */
export async function startGame(host: HTMLElement, events: GameEvents) {
  await initPlatform();

  const app = new Application();

  await app.init({
    background: GAME_CONFIG.background,
    // Follow the size of the host element, which React lays out
    resizeTo: host,
    // Capped at 2: a 3x phone screen looks almost the same at 2, and the
    // canvas needs less than half the memory
    resolution: Math.min(window.devicePixelRatio, 2),
    autoDensity: true,
    antialias: false,
  });

  // Lets the PixiJS DevTools browser extension inspect the scene
  initDevtools({ app });

  host.appendChild(app.canvas);

  // Assets are cached, so loading them again after a restart is instant
  await Assets.load([...assets], setLoadingProgress);

  app.stage.addChild(createMainScene(app, events));

  gameReady(app);

  // Removes the canvas and frees the scene and its GPU memory
  return () => app.destroy(true, { children: true });
}
