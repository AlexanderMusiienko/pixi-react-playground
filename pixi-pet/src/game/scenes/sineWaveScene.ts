import { Assets, Container, Graphics, Sprite, Text } from "pixi.js";
import type { Application, Ticker } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";
import { createToggle } from "@/game/elements/toggle.ts";
import { fitBoxToScreen, followScreenSize } from "@/game/layout.ts";
import { playSound } from "@/services/sound.ts";

const { amplitude, period, wavelength, waves, lineColor, textColor } =
  GAME_CONFIG.sineWave;
const { height: toggleHeight } = GAME_CONFIG.toggle;

/** Width of the track the bunny travels along before wrapping around */
const trackWidth = wavelength * waves;
/** Horizontal speed that covers one wavelength per period, in px/second */
const speed = wavelength / period;

/**
 * A bunny that rides along a sine wave. Its position is worked out from the
 * total time since the scene started, not by adding a little each frame:
 *
 *   x = (seconds * speed) % trackWidth
 *   y = sin(seconds / period * 2π) * amplitude
 *
 * Because position is a function of time, the bunny is always exactly where
 * it should be: a slow frame makes it jump ahead, it never falls behind, and
 * small rounding errors can't pile up like they do with `y += something`.
 */
export function createSineWaveScene(app: Application) {
  const scene = new Container();

  // The bunny and the curve it follows: what the toggle shows and hides
  const wave = new Container();

  // The path, drawn once as a guide. Points every 4 px are smooth enough.
  const path = new Graphics().moveTo(0, 0);
  for (let x = 4; x <= trackWidth; x += 4) {
    path.lineTo(x, Math.sin((x / wavelength) * Math.PI * 2) * amplitude);
  }
  path.stroke({ color: lineColor, alpha: 0.4, width: 2 });

  // The middle line the wave swings around
  const axis = new Graphics()
    .moveTo(0, 0)
    .lineTo(trackWidth, 0)
    .stroke({ color: lineColor, alpha: 0.15, width: 1 });

  const bunny = new Sprite(Assets.get("bunny"));
  bunny.anchor.set(0.5);
  bunny.scale.set(2);

  wave.addChild(axis, path, bunny);

  const info = new Text({
    text: "",
    style: {
      fontFamily: GAME_CONFIG.fontFamily,
      fill: textColor,
      fontSize: 18,
    },
  });
  info.anchor.set(0.5);
  info.position.set(trackWidth / 2, amplitude + 50);

  // High enough that the bunny (about 70 px tall at scale 2) clears it at
  // the top of the wave
  const toggleY = -amplitude - 80;
  const toggle = createToggle({
    label: "Show wave",
    value: true,
    onChange: (on) => {
      playSound("sfx-press");
      wave.visible = on;
    },
  });
  toggle.position.set(trackWidth / 2, toggleY);

  scene.addChild(wave, info, toggle);

  // Total time since the scene started, in milliseconds
  let elapsed = 0;

  const update = (ticker: Ticker) => {
    // elapsedMS is the real time since the last frame. (deltaMS is the same
    // but capped and scaled by ticker.speed; elapsedMS is the raw clock.)
    elapsed += ticker.elapsedMS;
    const seconds = elapsed / 1000;

    // `%` wraps x back to 0 at the end of the track. The track is a whole
    // number of wavelengths, so the curve continues seamlessly.
    bunny.x = (seconds * speed) % trackWidth;
    bunny.y = Math.sin((seconds / period) * Math.PI * 2) * amplitude;

    info.text = `elapsed: ${seconds.toFixed(1)} s · y = sin(t) × ${amplitude}`;
  };

  // Place the bunny before the first frame is drawn
  update(app.ticker);
  app.ticker.add(update);
  scene.once("destroyed", () => app.ticker?.remove(update));

  // Fixed layout: the button on top, the track in the middle, the text below
  const top = toggleY - toggleHeight / 2;
  const box = {
    x: -20,
    y: top,
    width: trackWidth + 40,
    height: amplitude + 70 - top,
  };

  followScreenSize(app, scene, (width, height) =>
    fitBoxToScreen(scene, box, width, height),
  );

  return scene;
}
