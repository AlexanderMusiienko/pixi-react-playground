import {
  AnimatedSprite,
  Assets,
  Container,
  Graphics,
  Sprite,
  Text,
  Texture,
} from "pixi.js";
import type { Application, Spritesheet } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";
import { createPanel } from "@/game/elements/panel.ts";
import { Button } from "@/game/elements/stateButton.ts";
import { createToggle } from "@/game/elements/toggle.ts";
import { followPanelLayout } from "@/game/layout.ts";
import { playSound } from "@/services/sound.ts";

const {
  gap,
  atlasPanel,
  buttonPanel,
  coinPanel,
  atlasPreviewWidth,
  coinScale,
  coinSpeed,
  textColor,
} = GAME_CONFIG.spritesheets;

const textStyle = {
  fontFamily: GAME_CONFIG.fontFamily,
  fill: textColor,
  fontSize: 16,
  align: "center",
} as const;

/** The names of the icon frames in the atlas JSON */
const ICONS = [
  "icon-star",
  "icon-heart",
  "icon-gem",
  "icon-bell",
  "icon-cherry",
  "icon-seven",
  "icon-crown",
  "icon-clover",
] as const;

/** A texture from the atlas by frame name; a typo fails loudly */
function frame(atlas: Spritesheet, name: string): Texture {
  const texture = atlas.textures[name];
  if (!texture) throw new Error(`No frame "${name}" in the atlas`);
  return texture;
}

/**
 * 1. The atlas itself. Every picture on this tab (icons, button states and
 * coin frames) is a rectangle of one PNG. The browser downloads one file,
 * the GPU holds one texture, and sprites that share it can be drawn in a
 * single batch.
 */
function createAtlasPanel(atlas: Spritesheet) {
  const panel = createPanel({
    title: "One atlas",
    hint: "One PNG + JSON holds all 24 pictures on this tab",
    width: atlasPanel.width,
    height: atlasPanel.height,
  });
  const middle = atlasPanel.width / 2;

  // The whole PNG: a Texture made from the atlas's source (the image on
  // the GPU) with no frame shows all of it, not one picture
  const whole = new Sprite(new Texture({ source: atlas.textureSource }));
  whole.scale.set(atlasPreviewWidth / whole.width);
  whole.position.set(middle - atlasPreviewWidth / 2, 80);

  const border = new Graphics()
    .rect(whole.x, whole.y, whole.width, whole.height)
    .stroke({ color: "#ffffff", width: 1, alpha: 0.4 });

  // The same icons as separate sprites: each Texture is the atlas source
  // plus a frame, the rectangle the JSON gave for that name
  const iconSize = 40;
  const iconStep = 46;
  const iconsLeft = middle - (iconStep * (ICONS.length - 1)) / 2;
  const icons = ICONS.map((name, i) => {
    const icon = new Sprite(frame(atlas, name));
    icon.anchor.set(0.5);
    icon.scale.set(iconSize / icon.width);
    icon.position.set(iconsLeft + i * iconStep, whole.y + whole.height + 45);
    return icon;
  });

  const caption = new Text({
    text: 'Sprites cut from it: atlas.textures["icon-star"], ...',
    style: { ...textStyle, fontSize: 14 },
  });
  caption.anchor.set(0.5, 0);
  caption.position.set(middle, whole.y + whole.height + 75);

  panel.addChild(border, whole, ...icons, caption);
  return panel;
}

/**
 * 2. The Button from "Hit area and Button State", whose four looks are now
 * frames of the atlas instead of tinted Graphics
 */
function createAtlasButtonPanel() {
  const panel = createPanel({
    title: "Buttons from the atlas",
    hint: "Each state shows another frame. Hover, press, switch off",
    width: buttonPanel.width,
    height: buttonPanel.height,
  });
  const middle = buttonPanel.width / 2;

  const frameText = new Text({ text: "", style: textStyle });
  frameText.anchor.set(0.5, 0);
  frameText.position.set(middle, 185);

  const showFrame = (shape: string) => (state: string) =>
    (frameText.text = `frame: button-${shape}-${state}`);

  let presses = 0;
  const pressText = new Text({ text: "presses: 0", style: textStyle });
  pressText.anchor.set(0.5, 0);
  pressText.position.set(middle, 380);

  const onPress = () => {
    playSound("sfx-press");
    presses++;
    pressText.text = `presses: ${presses}`;
  };

  const rectButton = new Button({ label: "Atlas button", skin: "atlas" })
    .onPress(onPress)
    .onStateChange(showFrame("rect"));
  rectButton.position.set(middle, 135);

  const roundButton = new Button({
    label: "Go",
    shape: "circle",
    skin: "atlas",
  })
    .onPress(onPress)
    .onStateChange(showFrame("circle"));
  roundButton.position.set(middle, 290);

  showFrame("rect")("idle");

  const enabledToggle = createToggle({
    label: "Enabled",
    value: true,
    onChange: (on) => {
      playSound("sfx-press");
      rectButton.setEnabled(on);
      roundButton.setEnabled(on);
    },
  });
  enabledToggle.position.set(middle, 460);

  panel.addChild(rectButton, roundButton, frameText, pressText, enabledToggle);
  return panel;
}

/**
 * 3. AnimatedSprite: a Sprite that flips through a list of textures, here
 * the 8 coin frames the atlas JSON lists under "animations".
 */
function createCoinPanel(atlas: Spritesheet) {
  const panel = createPanel({
    title: "AnimatedSprite",
    hint: "8 coin frames from the atlas. Try each method",
    width: coinPanel.width,
    height: coinPanel.height,
  });
  const middle = coinPanel.width / 2;

  const frames = atlas.animations.coin;
  if (!frames) throw new Error('No "coin" animation in the atlas');

  const coin = new AnimatedSprite(frames);
  coin.anchor.set(0.5);
  coin.scale.set(coinScale);
  coin.position.set(middle, 180);
  // How many frames to advance per tick: 1 would be 60 frames a second
  coin.animationSpeed = coinSpeed;

  const status = new Text({ text: "", style: { ...textStyle, fontSize: 20 } });
  status.anchor.set(0.5, 0);
  status.position.set(middle, 270);

  let completes = 0;
  const completeText = new Text({ text: "", style: textStyle });
  completeText.anchor.set(0.5, 0);
  completeText.position.set(middle, 305);

  const showStatus = () => {
    // currentFrame counts from 0, totalFrames is the length of the list
    status.text =
      `frame ${coin.currentFrame} of 0-${coin.totalFrames - 1} · ` +
      `${coin.playing ? "playing" : "stopped"} · loop ${coin.loop ? "on" : "off"}`;
    completeText.text = `onComplete called: ${completes}`;
  };

  // Called by the AnimatedSprite itself
  coin.onFrameChange = showStatus;
  // Only fires when loop is false and the last frame is reached. With loop
  // on, the animation never ends (onLoop fires each round instead).
  coin.onComplete = () => {
    completes++;
    showStatus();
  };

  coin.loop = true;
  coin.play();
  showStatus();

  // The four controls, each one AnimatedSprite call
  const controls: [string, () => void][] = [
    [
      "play()",
      () => {
        coin.loop = true;
        // Carries on from the current frame
        coin.play();
      },
    ],
    ["stop()", () => coin.stop()],
    // Jumps to frame 3 (the fourth: counting starts at 0) and stays there
    ["gotoAndStop(3)", () => coin.gotoAndStop(3)],
    [
      "Play once",
      () => {
        coin.loop = false;
        // From the first frame, so there is a whole turn to watch
        coin.gotoAndPlay(0);
      },
    ],
  ];

  const buttons = controls.map(([label, action], i) => {
    const button = new Button({ label, skin: "atlas" }).onPress(() => {
      playSound("sfx-press");
      action();
      showStatus();
    });
    const column = i % 2;
    const row = Math.floor(i / 2);
    button.position.set(middle + (column ? 120 : -120), 385 + row * 80);
    return button;
  });

  panel.addChild(coin, status, completeText, ...buttons);
  return panel;
}

/** Three panels: the atlas, buttons drawn from it, and an animated coin */
export function createSpritesheetScene(app: Application) {
  const scene = new Container();
  const atlas = Assets.get<Spritesheet>("ui-atlas");

  const panels = [
    createAtlasPanel(atlas),
    createAtlasButtonPanel(),
    createCoinPanel(atlas),
  ];
  scene.addChild(...panels);

  followPanelLayout(app, scene, panels, gap);

  return scene;
}
