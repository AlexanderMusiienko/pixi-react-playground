import type { sound as SoundLibrary } from "@pixi/sound";
import { Assets } from "pixi.js";

import { sounds } from "@/game/assets.ts";
import type { SoundAlias } from "@/game/assets.ts";

/**
 * Browsers block audio until the player interacts with the page (a click,
 * tap or key press). @pixi/sound creates its AudioContext as soon as it is
 * imported, so importing it at startup makes Chrome warn "The AudioContext
 * was not allowed to start".
 *
 * So the library and the sound files are loaded lazily: `import()` (with
 * brackets) downloads and runs a module only when this code reaches it,
 * which here is the first click or key press. Vite puts @pixi/sound in its
 * own small file for that.
 */
let loading: Promise<typeof SoundLibrary> | undefined;

function loadSound() {
  loading ??= import("@pixi/sound").then(async ({ sound }) => {
    // Importing @pixi/sound also teaches Assets how to load audio files
    await Assets.load([...sounds]);
    return sound;
  });
  return loading;
}

// Start loading on the first gesture, so it's usually ready by the time a
// button's click handler asks for a sound. `once` removes the listeners
// after they fire.
window.addEventListener("pointerdown", loadSound, { once: true });
window.addEventListener("keydown", loadSound, { once: true });

let enabled = true;

/** Turns every sound on or off, for a "Sound" setting */
export function setSoundEnabled(value: boolean) {
  enabled = value;
}

/** Whether sounds play (see setSoundEnabled) */
export function isSoundEnabled() {
  return enabled;
}

/**
 * Plays a sound from assets.ts. Going through this one function means the
 * on/off setting above works everywhere at once.
 */
export function playSound(alias: SoundAlias) {
  if (!enabled) return;
  void loadSound().then((sound) => sound.play(alias));
}
