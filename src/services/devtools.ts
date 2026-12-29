import { initDevtools } from "@pixi/devtools";
import type { Application } from "pixi.js";

/**
 * The PixiJS DevTools browser extension puts a helper on `window`. It is not
 * part of any typed API, so only the one method used below is described.
 */
type DevtoolsWindow = Window & {
  __PIXI_DEVTOOLS_WRAPPER__?: { reset: () => void };
};

/** Lets the PixiJS DevTools browser extension inspect `app` */
export function connectDevtools(app: Application) {
  // The extension may be missing or refuse; the game runs fine without it
  initDevtools({ app }).catch((error: unknown) =>
    console.warn("PixiJS DevTools could not connect:", error),
  );
}

/**
 * Call right before destroying the app that `connectDevtools` was given.
 *
 * While its panel is open, the extension patches a few renderer methods to
 * measure them, and remembers that renderer. When the next app starts (after
 * a hot reload, for example) the extension undoes those patches on the
 * renderer it remembers. If that renderer was already destroyed, its parts
 * are null and `app.init()` throws "Cannot read properties of null (reading
 * 'batch')". Asking the extension to undo them now, while the renderer still
 * exists, avoids that. Without the extension installed this does nothing.
 */
export function disconnectDevtools() {
  (window as DevtoolsWindow).__PIXI_DEVTOOLS_WRAPPER__?.reset();
}
