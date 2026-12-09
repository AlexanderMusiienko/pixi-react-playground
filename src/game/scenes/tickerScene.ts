import { Assets, Container, Sprite, Text } from "pixi.js";
import type { Application, Ticker } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";
import { createButton } from "@/game/elements/button.ts";
import { createToggle } from "@/game/elements/toggle.ts";
import { fitBoxToScreen, followScreenSize } from "@/game/layout.ts";
import { playSound } from "@/services/sound.ts";

const { spinSpeed, spriteScale, spacing, fpsLimit, textColor } =
  GAME_CONFIG.tickerDemo;
const { height: buttonHeight } = GAME_CONFIG.button;

/**
 * Two bunnies spinning at "the same" speed, to show why animation code
 * multiplies by `ticker.deltaTime`:
 *
 * - left:  rotation += speed                     (a fixed step per frame)
 * - right: rotation += speed * ticker.deltaTime  (a step scaled by time)
 *
 * At 60 fps deltaTime is 1, so both look the same. Turn on the 30 FPS limit
 * and the ticker runs half as often: the left bunny slows to half speed,
 * while deltaTime becomes 2 and the right bunny keeps its speed. The same
 * thing happens for real on slow phones, or on 120 Hz screens the other way.
 */
export function createTickerScene(app: Application) {
  const scene = new Container();

  const textStyle = {
    fontFamily: GAME_CONFIG.fontFamily,
    fill: textColor,
    fontSize: 18,
    align: "center",
  } as const;

  // A sprite with a label and a turn counter under it
  const createSpinner = (x: number, title: string) => {
    const sprite = new Sprite(Assets.get("bunny"));
    // Spin around the middle instead of the top-left corner
    sprite.anchor.set(0.5);
    sprite.scale.set(spriteScale);
    sprite.x = x;

    const label = new Text({ text: title, style: textStyle });
    label.anchor.set(0.5, 0);
    label.position.set(x, 70);

    const turns = new Text({ text: "", style: textStyle });
    turns.anchor.set(0.5, 0);
    turns.position.set(x, 120);

    return { sprite, label, turns };
  };

  const fixed = createSpinner(0, "without deltaTime\nrotation += speed");
  const timed = createSpinner(
    spacing,
    "with deltaTime\nrotation += speed * deltaTime",
  );

  // Everything the toggle shows and hides, in one container
  const spinners = new Container();
  spinners.addChild(
    fixed.sprite,
    fixed.label,
    fixed.turns,
    timed.sprite,
    timed.label,
    timed.turns,
  );

  const fpsText = new Text({ text: "", style: textStyle });
  fpsText.anchor.set(0.5);
  fpsText.position.set(spacing / 2, -80);

  const fpsButton = createButton("");
  fpsButton.position.set(spacing / 2 - 115, -150);

  const spritesToggle = createToggle({
    label: "Show sprites",
    value: true,
    onChange: (on) => {
      playSound("sfx-press");
      spinners.visible = on;
    },
  });
  spritesToggle.position.set(spacing / 2 + 115, -150);

  scene.addChild(spinners, fpsText, fpsButton, spritesToggle);

  // app.ticker is shared by every tab, so remember its setting and put it
  // back when this scene is destroyed. 0 means "no limit".
  const previousMaxFPS = app.ticker.maxFPS;

  const updateFpsButton = () =>
    fpsButton.setLabel(
      app.ticker.maxFPS ? `FPS limit: ${app.ticker.maxFPS}` : "FPS limit: off",
    );
  updateFpsButton();

  fpsButton.on("pointertap", () => {
    playSound("sfx-press");
    // maxFPS makes the ticker skip frames until enough time has passed, so
    // the game updates (and draws) at most this many times per second
    app.ticker.maxFPS = app.ticker.maxFPS ? 0 : fpsLimit;
    updateFpsButton();
  });

  const turnsOf = (sprite: Sprite) =>
    `${(sprite.rotation / (Math.PI * 2)).toFixed(1)} turns`;

  let sinceFpsUpdate = 0;

  const update = (ticker: Ticker) => {
    fixed.sprite.rotation += spinSpeed;
    // deltaTime is how many 60 fps frames have passed since the last update:
    // about 1 at 60 fps, 2 at 30 fps, 0.5 at 120 fps
    timed.sprite.rotation += spinSpeed * ticker.deltaTime;

    fixed.turns.text = turnsOf(fixed.sprite);
    timed.turns.text = turnsOf(timed.sprite);

    // ticker.FPS jumps around a bit, so show it only a few times a second
    sinceFpsUpdate += ticker.deltaMS;
    if (sinceFpsUpdate > 250) {
      sinceFpsUpdate = 0;
      fpsText.text = `${Math.round(ticker.FPS)} FPS · deltaTime ${ticker.deltaTime.toFixed(2)}`;
    }
  };

  app.ticker.add(update);

  scene.once("destroyed", () => {
    app.ticker?.remove(update);
    if (app.ticker) app.ticker.maxFPS = previousMaxFPS;
  });

  // Fixed layout: buttons on top, the two bunnies with their labels below
  const box = {
    x: -130,
    y: -150 - buttonHeight / 2,
    width: spacing + 260,
    height: 150 + buttonHeight / 2 + 150,
  };

  followScreenSize(app, scene, (width, height) =>
    fitBoxToScreen(scene, box, width, height),
  );

  return scene;
}
