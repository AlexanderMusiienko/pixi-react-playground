// Registers PixiJS 3D, so app.init loads its WebGL or WebGPU code. Keep this
// import here even if your 3D code moves to a lazily loaded file.
import "@pixi/3d";
import { Application, Assets } from "pixi.js";
import type { Container } from "pixi.js";
import { DEFAULTS as TWEEN_DEFAULTS } from "tweedle.js";

import { assets } from "@/game/assets.ts";
import { GAME_CONFIG } from "@/game/config.ts";
import { SCENES } from "@/game/examples.ts";
import { connectDevtools, disconnectDevtools } from "@/services/devtools.ts";
import {
  gameReady,
  initPlatform,
  setLoadingProgress,
} from "@/services/platform.ts";
import type { ExampleId } from "@/shared/examples.ts";
import type { GameEvents } from "@/shared/types.ts";

// @pixi/ui animates its buttons with tweedle.js, which keeps every running
// animation in one shared list. If a button is destroyed mid-animation (say
// you switch tabs while it is still shrinking back from a hover), its
// animation stays in that list and crashes the next time it updates. This
// check makes tweedle skip, and drop, animations whose target is destroyed.
// It must run before any button is created, so it sits at the top level.
TWEEN_DEFAULTS.safetyCheckFunction = (target) =>
  !(target as Container).destroyed;

/** What `startGame` hands back to React */
export type Game = {
  /**
   * Destroys the scene on screen, if any, and shows this example instead.
   * null shows no scene at all (just the background).
   */
  showExample: (id: ExampleId | null) => void;
  /** Removes the canvas and frees everything, GPU memory included */
  destroy: () => void;
};

/**
 * Starts PixiJS inside `host`. The game knows nothing about React: React only
 * calls `startGame` and then the functions of the `Game` it returns.
 */
export async function startGame(
  host: HTMLElement,
  events: GameEvents,
): Promise<Game> {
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

  // Lets the PixiJS DevTools browser extension inspect the scene. Only in
  // development: `import.meta.env.DEV` is replaced by `false` in production
  // builds, so players can't poke around in the game from their console.
  if (import.meta.env.DEV) connectDevtools(app);

  host.appendChild(app.canvas);

  // resizeTo only reacts to the window changing size. The host can change
  // size on its own too, for example when a second row of tabs appears above
  // it, so watch the element itself and resize the canvas with it.
  const hostObserver = new ResizeObserver(() => app.resize());
  hostObserver.observe(host);

  // Assets are cached, so loading them again after a restart is instant
  await Assets.load([...assets], setLoadingProgress);

  gameReady(app);

  // One Application (one canvas, one WebGL context) serves every example;
  // switching tabs only swaps the scene on its stage. Making a new
  // Application per tab would also work, but starting one is slow and
  // browsers only allow a handful of WebGL contexts per page.
  let current: Container | undefined;

  const showExample = (id: ExampleId | null) => {
    // `children: true` destroys the whole tree under the scene too. Shared
    // textures (like the bunny, owned by Assets) are left alone, so the next
    // scene can use them straight away.
    current?.destroy({ children: true });
    current = undefined;

    if (id === null) return;
    current = SCENES[id](app, events);
    app.stage.addChild(current);
  };

  return {
    showExample,
    destroy: () => {
      // Must come first: the extension needs the renderer to still exist
      disconnectDevtools();
      hostObserver.disconnect();
      app.destroy(true, { children: true });
    },
  };
}
