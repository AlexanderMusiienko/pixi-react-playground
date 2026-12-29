import gsap from "gsap";
import {
  Assets,
  BlurFilter,
  ColorMatrixFilter,
  Container,
  FillGradient,
  Graphics,
  Sprite,
  Text,
} from "pixi.js";
import type { Application, Spritesheet, Texture, Ticker } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";
import { createPanel } from "@/game/elements/panel.ts";
import type { Panel } from "@/game/elements/panel.ts";
import { Button } from "@/game/elements/stateButton.ts";
import { createToggle } from "@/game/elements/toggle.ts";
import { followGridLayout } from "@/game/layout.ts";
import { playSound } from "@/services/sound.ts";

const config = GAME_CONFIG.masksFilters;

/** One demo: its panel, plus what to do every frame (if anything) */
type Demo = { panel: Panel; update?: (ticker: Ticker) => void };

const textStyle = {
  fontFamily: GAME_CONFIG.fontFamily,
  fill: config.textColor,
  fontSize: 15,
  align: "center",
} as const;

/** The atlas icons the demos use */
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

/**
 * Every demo works inside the same 400 x 200 area of its panel (the size
 * the task gives for the masked window), with controls underneath
 */
const AREA = {
  x: (config.panel.width - config.window.width) / 2,
  y: GAME_CONFIG.panel.contentTop + 8,
  width: config.window.width,
  height: config.window.height,
};
const MIDDLE = config.panel.width / 2;
/** Where the line of text under the area goes */
const INFO_Y = AREA.y + AREA.height + 10;
/** Where the row of controls goes */
const CONTROLS_Y = config.panel.height - 40;

/** The n-th icon of the atlas (wrapping round), for filling grids */
function icon(atlas: Spritesheet, n: number): Texture {
  const name = ICONS[n % ICONS.length] as string;
  const texture = atlas.textures[name];
  if (!texture) throw new Error(`No frame "${name}" in the atlas`);
  return texture;
}

/** A sprite of `texture`, centred on its position and `size` px wide */
function iconSprite(texture: Texture, size: number) {
  const sprite = new Sprite(texture);
  sprite.anchor.set(0.5);
  sprite.scale.set(size / texture.width);
  return sprite;
}

/** The dark rectangle every demo draws its area on */
function areaBackground() {
  return new Graphics()
    .roundRect(AREA.x, AREA.y, AREA.width, AREA.height, 8)
    .fill(config.areaColor);
}

function infoText() {
  const text = new Text({ text: "", style: textStyle });
  text.anchor.set(0.5, 0);
  text.position.set(MIDDLE, INFO_Y);
  return text;
}

/** A Button shrunk to fit a row of controls */
function smallButton(label: string, x: number, onPress: () => void) {
  const button = new Button({ label }).onPress(() => {
    playSound("sfx-press");
    onPress();
  });
  // The wrapper does the shrinking, so the button's own hover/press scale
  // (set on the button itself) still works
  const wrapper = new Container();
  wrapper.scale.set(0.6);
  wrapper.position.set(x, CONTROLS_Y);
  wrapper.addChild(button);
  return wrapper;
}

/**
 * Frames per second, smoothed so the number doesn't jitter. The raw value
 * is 1000 / the milliseconds the last frame took.
 */
class FpsMeter {
  value = 0;

  add(ticker: Ticker) {
    const now = 1000 / ticker.deltaMS;
    // Each frame moves the average 5% of the way towards the new value
    this.value = this.value ? this.value * 0.95 + now * 0.05 : now;
  }

  /** The average as text, or a dash before the first frame */
  text() {
    return this.value ? this.value.toFixed(0) : "–";
  }
}

/**
 * A soft white dot that fades out towards its edge: white in the middle,
 * see-through at the rim. Drawn once with a radial gradient and turned into
 * a texture, so sprites can share it. The spotlight uses it as an alpha
 * mask and the glow as a light.
 */
function createLightTexture(app: Application) {
  const size = 256;
  const gradient = new FillGradient({
    type: "radial",
    center: { x: 0.5, y: 0.5 },
    innerRadius: 0,
    outerCenter: { x: 0.5, y: 0.5 },
    outerRadius: 0.5,
    colorStops: [
      { offset: 0, color: "rgba(255, 255, 255, 1)" },
      { offset: 0.5, color: "rgba(255, 255, 255, 1)" },
      { offset: 1, color: "rgba(255, 255, 255, 0)" },
    ],
    textureSpace: "local",
  });
  const dot = new Graphics().rect(0, 0, size, size).fill(gradient);
  const texture = app.renderer.generateTexture(dot);
  dot.destroy();
  gradient.destroy();
  return texture;
}

/**
 * 1. A mask: `content.mask = shape` shows `content` only where `shape` is.
 * The shape itself isn't drawn; it's a stencil the GPU cuts with.
 */
function createWindowDemo(atlas: Spritesheet): Demo {
  const panel = createPanel({
    title: "Mask: a 400 x 200 window",
    hint: "The picture moves; the mask shows part of it",
    ...config.panel,
  });
  const { width, height } = config.windowContent;

  // The picture: a gradient with a grid of icons, much bigger than the window
  const sky = new FillGradient({
    type: "linear",
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
    colorStops: [
      { offset: 0, color: config.windowColors.top },
      { offset: 1, color: config.windowColors.bottom },
    ],
    textureSpace: "local",
  });
  const content = new Container();
  content.addChild(new Graphics().rect(0, 0, width, height).fill(sky));
  const columns = 8;
  const rows = 4;
  for (let i = 0; i < columns * rows; i++) {
    const sprite = iconSprite(icon(atlas, i), 56);
    sprite.position.set(
      ((i % columns) + 0.5) * (width / columns),
      (Math.floor(i / columns) + 0.5) * (height / rows),
    );
    content.addChild(sprite);
  }

  // The window. A mask must be in the scene (here, a child of the panel) so
  // it moves with the panel when the layout moves or scales it.
  const windowMask = new Graphics()
    .rect(AREA.x, AREA.y, AREA.width, AREA.height)
    .fill("#ffffff");
  content.mask = windowMask;

  const frame = new Graphics()
    .rect(AREA.x, AREA.y, AREA.width, AREA.height)
    .stroke({ color: "#ffffff", width: 2 });

  const maskToggle = createToggle({
    label: "Mask",
    value: true,
    onChange: (on) => {
      playSound("sfx-press");
      content.mask = on ? windowMask : null;
      // A mask that isn't used as one is drawn like any other Graphics
      windowMask.visible = on;
    },
  });
  maskToggle.position.set(MIDDLE, CONTROLS_Y);

  panel.addChild(content, windowMask, frame, maskToggle);
  panel.once("destroyed", () => sky.destroy());

  // The picture drifts so every part of the window stays covered: its
  // left edge swings between the window's left edge and as far left as
  // the picture's width allows (the same for top)
  const spareX = width - AREA.width;
  const spareY = height - AREA.height;
  let time = 0;
  const update = (ticker: Ticker) => {
    time += ticker.deltaMS / 1000;
    content.x = AREA.x - spareX * (0.5 + 0.5 * Math.sin(time * 0.5));
    content.y = AREA.y - spareY * (0.5 + 0.5 * Math.cos(time * 0.37));
  };

  return { panel, update };
}

/**
 * 2. An inverse mask: `setMask({ mask, inverse: true })` hides the object
 * where the mask is, the opposite of a normal mask. Here it cuts a hole
 * in a dark cover. The hole is either a Graphics circle (a stencil mask:
 * hard edge) or a sprite of a soft dot (an alpha mask: its see-through
 * pixels let the cover through, so the edge fades).
 */
function createSpotlightDemo(atlas: Spritesheet, light: Texture): Demo {
  const panel = createPanel({
    title: "Spotlight: inverse mask",
    hint: "Move the pointer over the picture",
    ...config.panel,
  });
  const radius = config.spotlightRadius;

  const picture = new Container();
  picture.addChild(areaBackground());
  const columns = 7;
  const rows = 3;
  for (let i = 0; i < columns * rows; i++) {
    const sprite = iconSprite(icon(atlas, i * 3), 44);
    sprite.position.set(
      AREA.x + ((i % columns) + 0.5) * (AREA.width / columns),
      AREA.y + (Math.floor(i / columns) + 0.5) * (AREA.height / rows),
    );
    picture.addChild(sprite);
  }

  const cover = new Graphics()
    .rect(AREA.x, AREA.y, AREA.width, AREA.height)
    .fill({ color: "#000000", alpha: config.spotlightDarkness });

  const hardHole = new Graphics().circle(0, 0, radius).fill("#ffffff");
  // The dot is solid out to half its radius and fades after that, so twice
  // the hole's size makes its solid middle as big as the hard hole
  const softHole = iconSprite(light, radius * 4);
  const holes = [hardHole, softHole];

  const cutHole = (soft: boolean) => {
    const hole = soft ? softHole : hardHole;
    cover.setMask({ mask: hole, inverse: true });
    // Only the hole in use is a mask; the other one would be drawn
    hardHole.visible = !soft;
    softHole.visible = soft;
  };
  cutHole(false);

  // The cover keeps the mask from spilling out of the area: outside its
  // rectangle there is nothing to cut
  const frame = new Graphics()
    .rect(AREA.x, AREA.y, AREA.width, AREA.height)
    .stroke({ color: "#ffffff", width: 1, alpha: 0.4 });

  const softToggle = createToggle({
    label: "Soft edge (alpha mask)",
    value: false,
    onChange: (on) => {
      playSound("sfx-press");
      cutHole(on);
    },
  });
  softToggle.position.set(MIDDLE, CONTROLS_Y);

  const info = infoText();
  info.text = "cover.setMask({ mask: hole, inverse: true })";

  panel.addChild(picture, cover, ...holes, frame, info, softToggle);

  // Over the picture, the light follows the pointer. The panel listens,
  // not the cover: the hole would make the cover miss the pointer.
  let pointer: { x: number; y: number } | null = null;
  panel.eventMode = "static";
  panel.on("pointermove", (event) => {
    const at = panel.toLocal(event.global);
    const inside =
      at.x >= AREA.x &&
      at.x <= AREA.x + AREA.width &&
      at.y >= AREA.y &&
      at.y <= AREA.y + AREA.height;
    pointer = inside ? at : null;
  });
  panel.on("pointerleave", () => (pointer = null));

  // Otherwise it wanders round the area on its own
  let time = 0;
  const update = (ticker: Ticker) => {
    time += ticker.deltaMS / 1000;
    const x = pointer
      ? pointer.x
      : MIDDLE + Math.cos(time * 0.8) * (AREA.width / 2 - radius);
    const y = pointer
      ? pointer.y
      : AREA.y + AREA.height / 2 + Math.sin(time * 1.3) * (AREA.height / 4);
    for (const hole of holes) hole.position.set(x, y);
  };

  return { panel, update };
}

/**
 * 3. A filter: `container.filters = [new BlurFilter()]` draws the container
 * into a texture first, then runs the filter's shader over that texture.
 * Blur runs its shader several times (quality = passes each way), so it
 * costs GPU time every frame it's on.
 */
function createModalDemo(atlas: Spritesheet): Demo {
  const panel = createPanel({
    title: "Blur behind a modal",
    hint: "Open the modal; switch the blur and watch the FPS",
    ...config.panel,
  });

  // The busy background: icons bouncing round the area
  const backdrop = new Container();
  backdrop.addChild(areaBackground());
  const bouncers = Array.from({ length: config.bouncers }, (_, i) => {
    const sprite = iconSprite(icon(atlas, i), 36);
    sprite.position.set(
      AREA.x + 20 + Math.random() * (AREA.width - 40),
      AREA.y + 20 + Math.random() * (AREA.height - 40),
    );
    const angle = Math.random() * Math.PI * 2;
    backdrop.addChild(sprite);
    return { sprite, vx: Math.cos(angle) * 1.5, vy: Math.sin(angle) * 1.5 };
  });

  const blur = new BlurFilter(config.blur);
  let blurOn = true;

  // The modal: a dimmed area with a box on top
  const modal = new Container();
  const dim = new Graphics()
    .rect(AREA.x, AREA.y, AREA.width, AREA.height)
    .fill({ color: "#000000", alpha: 0.3 });
  const box = new Graphics()
    .roundRect(MIDDLE - 130, AREA.y + 30, 260, 140, 14)
    .fill("#2b2d42")
    .stroke({ color: GAME_CONFIG.panel.titleColor, width: 2 });
  const title = new Text({
    text: "Big win!",
    style: { ...textStyle, fontSize: 26, fill: GAME_CONFIG.panel.titleColor },
  });
  title.anchor.set(0.5);
  title.position.set(MIDDLE, AREA.y + 70);
  const close = new Button({ label: "Close" }).onPress(() => {
    playSound("sfx-press");
    showModal(false);
  });
  const closeWrapper = new Container();
  closeWrapper.scale.set(0.55);
  closeWrapper.position.set(MIDDLE, AREA.y + 130);
  closeWrapper.addChild(close);
  modal.addChild(dim, box, title, closeWrapper);

  // The filter is only on while the modal covers the backdrop
  const applyBlur = () => {
    backdrop.filters = modal.visible && blurOn ? [blur] : [];
  };
  const showModal = (on: boolean) => {
    modal.visible = on;
    applyBlur();
  };
  showModal(false);

  const open = smallButton("Open modal", MIDDLE - 95, () => showModal(true));
  const blurToggle = createToggle({
    label: "Blur",
    value: blurOn,
    onChange: (on) => {
      playSound("sfx-press");
      blurOn = on;
      applyBlur();
    },
  });
  blurToggle.position.set(MIDDLE + 120, CONTROLS_Y);

  const info = infoText();
  panel.addChild(backdrop, modal, info, open, blurToggle);
  panel.once("destroyed", () => blur.destroy());

  // Two averages: frames drawn with the blur on, and frames with it off
  const withBlur = new FpsMeter();
  const withoutBlur = new FpsMeter();
  let sinceText = 0;

  const update = (ticker: Ticker) => {
    for (const bouncer of bouncers) {
      const { sprite } = bouncer;
      sprite.x += bouncer.vx * ticker.deltaTime;
      sprite.y += bouncer.vy * ticker.deltaTime;
      if (sprite.x < AREA.x + 18 || sprite.x > AREA.x + AREA.width - 18) {
        bouncer.vx *= -1;
      }
      if (sprite.y < AREA.y + 18 || sprite.y > AREA.y + AREA.height - 18) {
        bouncer.vy *= -1;
      }
    }

    const blurred = (backdrop.filters?.length ?? 0) > 0;
    (blurred ? withBlur : withoutBlur).add(ticker);

    // Redrawing a Text costs time too, so only a few times a second
    sinceText += ticker.deltaMS;
    if (sinceText > 300) {
      sinceText = 0;
      info.text = `FPS without blur: ${withoutBlur.text()} · with blur: ${withBlur.text()}`;
    }
  };

  return { panel, update };
}

/**
 * 4. A blend mode decides how a sprite's colours mix with what's already
 * drawn under it. "normal" covers it; "add" adds the colours together, so
 * it can only brighten. A soft dot with "add" on a dark background looks
 * like light, which is why glows use it.
 */
function createGlowDemo(atlas: Spritesheet, light: Texture): Demo {
  const panel = createPanel({
    title: 'Win glow: blendMode "add"',
    hint: "Spin; the winning symbol lights up",
    ...config.panel,
  });

  const count = config.glowSymbols;
  const step = AREA.width / count;
  const symbolY = AREA.y + AREA.height / 2;
  const symbols = Array.from({ length: count }, (_, i) => {
    const sprite = iconSprite(icon(atlas, i), 60);
    sprite.position.set(AREA.x + (i + 0.5) * step, symbolY);
    return sprite;
  });

  // The glow: a soft gold dot laid over the winner. With "add" the symbol
  // shows through and gets brighter; with "normal" the dot paints over it.
  const glow = iconSprite(light, 150);
  glow.tint = config.glowColor;
  glow.blendMode = "add";

  // Light pulses: up and down forever (yoyo plays it back in reverse)
  const pulse = gsap.to(glow, {
    alpha: 0.35,
    duration: 0.6,
    ease: "sine.inOut",
    repeat: -1,
    yoyo: true,
  });

  const spin = () => {
    for (const [i, symbol] of symbols.entries()) {
      symbol.texture = icon(atlas, Math.floor(Math.random() * ICONS.length));
      // A texture swap doesn't reset the scale, and every icon is the same size
      symbol.scale.set(60 / symbol.texture.width);
      symbol.position.set(AREA.x + (i + 0.5) * step, symbolY);
    }
    const winner = symbols[Math.floor(Math.random() * count)];
    glow.position.copyFrom(winner.position);
  };
  spin();

  const spinButton = smallButton("Spin", MIDDLE - 95, spin);
  const addToggle = createToggle({
    label: "add",
    value: true,
    onChange: (on) => {
      playSound("sfx-press");
      glow.blendMode = on ? "add" : "normal";
    },
  });
  addToggle.position.set(MIDDLE + 120, CONTROLS_Y);

  const info = infoText();
  info.text = "Switch add off: the light hides the symbol";

  // The glow is bigger than a cell; a mask keeps it inside the dark area
  const reel = new Container();
  const reelMask = areaBackground();
  reel.addChild(...symbols, glow);
  reel.mask = reelMask;

  panel.addChild(areaBackground(), reel, reelMask, info, spinButton, addToggle);
  panel.once("destroyed", () => pulse.kill());

  return { panel };
}

/**
 * 5. Two ways to grey out a disabled button:
 * - tint multiplies every pixel's colour. It's free (the sprite is drawn in
 *   the same batch as before), but it can only darken or colour things:
 *   a red button stays red, just darker.
 * - ColorMatrixFilter can turn colours grey. Like every filter, it draws
 *   the object into a texture first and then runs a shader over it: an
 *   extra pass, and the batch breaks. Fine for one button, costly for many.
 */
function createDisabledDemo(atlas: Spritesheet): Demo {
  const panel = createPanel({
    title: "Disabled: tint vs filter",
    hint: "Switch the cards off, then try 300 at once",
    ...config.panel,
  });

  const grey = new ColorMatrixFilter();
  grey.desaturate();
  // Second call multiplies onto the first instead of replacing it
  grey.brightness(0.6, true);

  // Two clickable cards, one greyed out each way
  const makeCard = (label: string, x: number, color: string) => {
    const card = new Container();
    card.addChild(
      new Graphics().roundRect(-90, -36, 180, 72, 12).fill(color),
      Object.assign(iconSprite(icon(atlas, 4), 40), { x: -55 }),
    );
    const text = new Text({
      text: label,
      style: { ...textStyle, fontSize: 17 },
    });
    text.anchor.set(0.5);
    text.x = 22;
    card.addChild(text);
    card.position.set(x, AREA.y + 40);
    card.eventMode = "static";
    card.cursor = "pointer";
    card.on("pointertap", () => playSound("sfx-press"));
    return card;
  };
  const tintCard = makeCard("tint", MIDDLE - 100, "#e63946");
  const filterCard = makeCard("filter", MIDDLE + 100, "#e63946");

  const cardsToggle = createToggle({
    label: "Enabled",
    value: true,
    onChange: (on) => {
      playSound("sfx-press");
      tintCard.tint = on ? "#ffffff" : config.disabledTint;
      filterCard.filters = on ? [] : [grey];
      for (const card of [tintCard, filterCard]) {
        // "none": no events at all, so no clicks and no pointer hand
        card.eventMode = on ? "static" : "none";
      }
    },
  });
  cardsToggle.position.set(MIDDLE, AREA.y + 98);

  // The stress test: a grid of small icons, greyed out one way or the other
  const columns = 30;
  const rows = config.stressCount / columns;
  const gridTop = AREA.y + 120;
  const cellW = AREA.width / columns;
  const cellH = (AREA.height - 120) / rows;
  const minis = Array.from({ length: config.stressCount }, (_, i) => {
    const sprite = iconSprite(icon(atlas, i), Math.min(cellW, cellH) - 1);
    sprite.position.set(
      AREA.x + ((i % columns) + 0.5) * cellW,
      gridTop + (Math.floor(i / columns) + 0.5) * cellH,
    );
    return sprite;
  });

  type Mode = "off" | "tint" | "filter";
  let mode: Mode = "off";
  const setMode = (next: Mode) => {
    mode = next;
    for (const mini of minis) {
      mini.tint = mode === "tint" ? config.disabledTint : "#ffffff";
      // Each sprite gets the filter, as 300 separate disabled buttons would:
      // 300 extra passes. One filter on their parent would be one pass.
      mini.filters = mode === "filter" ? [grey] : [];
    }
  };

  const modes: [Mode, string][] = [
    ["off", "Normal"],
    ["tint", "300 tint"],
    ["filter", "300 filter"],
  ];
  const modeButtons = modes.map(([value, label], i) =>
    smallButton(label, MIDDLE + (i - 1) * 140, () => setMode(value)),
  );

  const info = infoText();
  panel.addChild(
    areaBackground(),
    tintCard,
    filterCard,
    cardsToggle,
    ...minis,
    info,
    ...modeButtons,
  );
  panel.once("destroyed", () => grey.destroy());

  const fps = new FpsMeter();
  let sinceText = 0;
  const update = (ticker: Ticker) => {
    fps.add(ticker);
    sinceText += ticker.deltaMS;
    if (sinceText > 300) {
      sinceText = 0;
      info.text = `${config.stressCount} icons: ${mode} · ${fps.text()} FPS`;
    }
  };

  return { panel, update };
}

/**
 * Five panels: a masked window, a spotlight, a blurred modal, a glowing win
 * and two ways to grey out a button
 */
export function createEffectsScene(app: Application) {
  const scene = new Container();
  const atlas = Assets.get<Spritesheet>("ui-atlas");
  const light = createLightTexture(app);

  const demos = [
    createWindowDemo(atlas),
    createSpotlightDemo(atlas, light),
    createModalDemo(atlas),
    createGlowDemo(atlas, light),
    createDisabledDemo(atlas),
  ];
  const panels = demos.map((demo) => demo.panel);
  scene.addChild(...panels);
  followGridLayout(app, scene, panels, config.gap);

  const tick = (ticker: Ticker) => {
    for (const demo of demos) demo.update?.(ticker);
  };
  app.ticker.add(tick);

  scene.once("destroyed", () => {
    app.ticker?.remove(tick);
    // A texture made with generateTexture belongs to us, not to Assets
    light.destroy(true);
  });

  return scene;
}
