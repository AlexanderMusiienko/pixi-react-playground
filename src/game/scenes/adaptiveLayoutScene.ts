import {
  Assets,
  Container,
  FillGradient,
  Graphics,
  Sprite,
  Text,
} from "pixi.js";
import type { Application, Spritesheet, Texture } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";
import { Button } from "@/game/elements/stateButton.ts";
import { createToggle } from "@/game/elements/toggle.ts";
import { followScreenSize } from "@/game/layout.ts";
import { insetsOn, readSafeArea } from "@/services/safeArea.ts";
import type { Insets } from "@/services/safeArea.ts";
import { playSound } from "@/services/sound.ts";

const config = GAME_CONFIG.adaptiveLayout;

type Orientation = "landscape" | "portrait";

/** Where a HUD item hangs: which edges, plus an offset (see config.hud) */
type Anchor = {
  h: "left" | "center" | "right";
  v: "top" | "center" | "bottom";
  x: number;
  y: number;
};

/** A rectangle on screen, in screen pixels */
type Area = { x: number; y: number; width: number; height: number };

const textStyle = {
  fontFamily: GAME_CONFIG.fontFamily,
  fill: config.textColor,
  fontSize: 24,
} as const;

/** The atlas icons the reels show */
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

const randomItem = <T>(items: readonly T[]): T =>
  items[Math.floor(Math.random() * items.length)] as T;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/**
 * Places `item` inside `area`, hung on the edges `anchor` names. The item's
 * position must be its centre (all HUD items here are built that way).
 *
 * This is "edge-based anchoring": instead of "x = 1100", the item is "16 px
 * from the right edge". When the screen changes size, the edges move and the
 * item moves with them.
 */
function anchorTo(
  item: Container,
  area: Area,
  anchor: Anchor,
  margin: number,
  uiScale: number,
) {
  // Half the item's size on screen, so its edge (not its centre) lands
  // `margin` away from the area's edge
  const bounds = item.getLocalBounds();
  const halfWidth = (bounds.width * uiScale) / 2;
  const halfHeight = (bounds.height * uiScale) / 2;

  const x =
    anchor.h === "left"
      ? area.x + margin + halfWidth
      : anchor.h === "right"
        ? area.x + area.width - margin - halfWidth
        : area.x + area.width / 2;
  const y =
    anchor.v === "top"
      ? area.y + margin + halfHeight
      : anchor.v === "bottom"
        ? area.y + area.height - margin - halfHeight
        : area.y + area.height / 2;

  item.scale.set(uiScale);
  item.position.set(x + anchor.x * uiScale, y + anchor.y * uiScale);
}

/** A rounded label with a dark background: the balance display */
function createBalance() {
  const view = new Container();
  const background = new Graphics()
    .roundRect(-130, -30, 260, 60, 14)
    .fill({ color: config.reelsColor, alpha: 0.85 });
  const text = new Text({ text: "", style: textStyle });
  text.anchor.set(0.5);
  view.addChild(background, text);

  const show = (balance: number) => (text.text = `Balance: ${balance}`);
  return { view, show };
}

/**
 * The bet control: [−] Bet 10 [+]. The two buttons step through
 * config.bets.
 */
function createBet() {
  const view = new Container();
  let index = config.bets.indexOf(10);

  const background = new Graphics()
    .roundRect(-150, -36, 300, 72, 36)
    .fill({ color: config.reelsColor, alpha: 0.85 });

  const text = new Text({ text: "", style: textStyle });
  text.anchor.set(0.5);

  // Round buttons, shrunk: the Button's circle is made for a main action
  const step = (by: number) => () => {
    playSound("sfx-press");
    index = clamp(index + by, 0, config.bets.length - 1);
    show();
  };
  const minus = new Button({ label: "−", shape: "circle" }).onPress(step(-1));
  const plus = new Button({ label: "+", shape: "circle" }).onPress(step(1));
  for (const button of [minus, plus]) {
    // The Button sets its own scale per state, so shrink a wrapper instead
    const wrapper = new Container();
    wrapper.scale.set(0.62);
    wrapper.x = button === minus ? -110 : 110;
    wrapper.addChild(button);
    view.addChild(wrapper);
  }
  view.addChildAt(background, 0);
  view.addChild(text);

  const value = () => config.bets[index] ?? 1;
  const show = () => {
    text.text = `Bet ${value()}`;
    minus.setEnabled(index > 0);
    plus.setEnabled(index < config.bets.length - 1);
  };
  show();

  return { view, value };
}

/**
 * The reels: a grid of icon sprites in a dark box. Only the cell size
 * changes between orientations, so the grid is rebuilt by `arrange`.
 */
function createReels(atlas: Spritesheet) {
  const view = new Container();
  const background = new Graphics();
  const icons: Sprite[] = [];
  const iconTexture = (): Texture => {
    const texture = atlas.textures[randomItem(ICONS)];
    if (!texture) throw new Error("Icon missing from the atlas");
    return texture;
  };

  for (let i = 0; i < config.columns * config.rows; i++) {
    const icon = new Sprite(iconTexture());
    icon.anchor.set(0.5);
    icons.push(icon);
  }
  view.addChild(background, ...icons);

  /** Lays the grid out with cells of `cell` design pixels, centred on 0,0 */
  const arrange = (cell: number) => {
    const width = config.columns * cell;
    const height = config.rows * cell;
    background
      .clear()
      .roundRect(-width / 2 - 12, -height / 2 - 12, width + 24, height + 24, 20)
      .fill({ color: config.reelsColor, alpha: 0.9 });

    icons.forEach((icon, i) => {
      const column = i % config.columns;
      const row = Math.floor(i / config.columns);
      icon.position.set(
        -width / 2 + (column + 0.5) * cell,
        -height / 2 + (row + 0.5) * cell,
      );
      // Icons are 64 px pictures; fill 70% of the cell
      icon.scale.set((cell * 0.7) / 64);
    });
  };

  const spin = () => {
    for (const icon of icons) icon.texture = iconTexture();
  };

  return { view, arrange, spin };
}

/**
 * A small slot screen that adapts to any screen size and orientation:
 *
 *   background  full screen, stretched to cover every pixel
 *   world       the game, designed at a fixed size (1280 x 720 landscape,
 *               720 x 1280 portrait) and scaled to fit, centred
 *   hud         balance, Spin and Bet, hung on the screen edges at a
 *               readable size instead of shrinking with the world
 *   debug       outlines of the design area and the safe area, plus two
 *               switches
 *
 * Everything is placed by layout(width, height), which runs on every
 * resize, rotation included.
 */
export function createAdaptiveLayoutScene(app: Application) {
  const scene = new Container();
  const atlas = Assets.get<Spritesheet>("ui-atlas");

  // ----- Background -----

  // In "local" texture space, 0..1 means "from the top of the shape to its
  // bottom", so the same gradient stretches to any rectangle it fills
  const gradient = new FillGradient({
    type: "linear",
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
    colorStops: [
      { offset: 0, color: config.background.top },
      { offset: 1, color: config.background.bottom },
    ],
    textureSpace: "local",
  });
  const background = new Graphics();

  // ----- World (design coordinates) -----

  const world = new Container();
  const designArea = new Graphics();
  const title = new Text({
    text: "LUCKY PIXI",
    style: {
      ...textStyle,
      fontSize: 72,
      fontWeight: "bold",
      fill: config.titleColor,
    },
  });
  title.anchor.set(0.5);
  const reels = createReels(atlas);
  world.addChild(designArea, title, reels.view);

  // ----- HUD (screen coordinates) -----

  let balance: number = config.startBalance;
  const balanceView = createBalance();
  balanceView.show(balance);

  const bet = createBet();

  const spinButton = new Button({ label: "SPIN", shape: "circle" }).onPress(
    () => {
      playSound("sfx-press");
      if (balance < bet.value()) return;
      balance -= bet.value();
      reels.spin();
      // A pretend result: sometimes a win of 2-5 times the bet
      if (Math.random() < 0.3) {
        balance += bet.value() * (2 + Math.floor(Math.random() * 4));
      }
      balanceView.show(balance);
    },
  );
  // A wrapper, because the Button changes its own scale per state
  const spin = new Container();
  spin.addChild(spinButton);
  spinButton.scale.set(1.3);

  const hud = new Container();
  hud.addChild(balanceView.view, spin, bet.view);

  // ----- Debug -----

  let showDesignArea: boolean = config.showDesignArea;
  let fakeNotch = false;
  const safeAreaOutline = new Graphics();

  const debug = new Container();
  const designToggle = createToggle({
    label: "Design area",
    value: showDesignArea,
    onChange: (on) => {
      showDesignArea = on;
      relayout();
    },
  });
  const notchToggle = createToggle({
    label: "Fake notch",
    value: fakeNotch,
    onChange: (on) => {
      fakeNotch = on;
      relayout();
    },
  });
  debug.addChild(designToggle, notchToggle);

  scene.addChild(background, world, safeAreaOutline, hud, debug);

  // ----- Layout -----

  let orientation: Orientation | undefined;

  /** Moves the world's content to where this orientation's design wants it */
  const applyOrientation = (next: Orientation) => {
    orientation = next;
    const design = config.design[next];
    const centre = config.reelsCentre[next];
    reels.view.position.set(centre.x, centre.y);
    reels.arrange(config.cellSize[next]);
    title.position.set(config.titleCentre[next].x, config.titleCentre[next].y);

    designArea
      .clear()
      .rect(0, 0, design.width, design.height)
      .stroke({ color: config.designAreaColor, width: 4 });
  };

  /** The canvas's safe area insets, real or pretend */
  const safeInsets = (current: Orientation): Insets =>
    fakeNotch
      ? config.fakeNotch[current]
      : insetsOn(app.canvas, readSafeArea());

  const layout = (width: number, height: number) => {
    // 1. Orientation: a separate layout for tall screens. Rotating a phone
    // fires a resize, so this is also where the switch happens.
    const next: Orientation = width >= height ? "landscape" : "portrait";
    if (next !== orientation) applyOrientation(next);
    const design = config.design[next];

    // 2. Background: covers the whole screen, notch and all
    background.clear().rect(0, 0, width, height).fill(gradient);

    // 3. Safe area: the part of the screen nothing important may cover
    const insets = safeInsets(next);
    const safe: Area = {
      x: insets.left,
      y: insets.top,
      width: width - insets.left - insets.right,
      height: height - insets.top - insets.bottom,
    };

    // 4. World: scaled to fit the safe area ("contain": all of the design
    // stays visible, with empty space on two sides if the shapes differ),
    // then centred in it
    const scale = Math.min(
      safe.width / design.width,
      safe.height / design.height,
    );
    world.scale.set(scale);
    world.position.set(
      safe.x + (safe.width - design.width * scale) / 2,
      safe.y + (safe.height - design.height * scale) / 2,
    );

    // 5. HUD: hung on the safe area's edges. It follows the world's scale
    // within limits, so it stays readable on a phone and doesn't get huge
    // on a 4K monitor.
    const uiScale = clamp(scale, config.minUiScale, config.maxUiScale);
    const spots = config.hud[next];
    const margin = config.hudMargin;
    anchorTo(balanceView.view, safe, spots.balance, margin, uiScale);
    anchorTo(spin, safe, spots.spin, margin, uiScale);
    anchorTo(bet.view, safe, spots.bet, margin, uiScale);

    // 6. Debug outlines and switches
    designArea.visible = showDesignArea;
    safeAreaOutline.clear();
    if (showDesignArea) {
      safeAreaOutline
        .rect(safe.x, safe.y, safe.width, safe.height)
        .stroke({ color: config.safeAreaColor, width: 2, alpha: 0.8 });
    }
    // The switches sit under each other in the top-right corner
    debug.scale.set(uiScale * 0.8);
    const debugWidth = Math.max(designToggle.width, notchToggle.width);
    designToggle.position.set(-debugWidth / 2, 20);
    notchToggle.position.set(-debugWidth / 2, 64);
    debug.position.set(safe.x + safe.width - margin, safe.y + margin);
  };

  const relayout = () => layout(app.screen.width, app.screen.height);

  scene.once("destroyed", () => gradient.destroy());

  // Calls layout() now and on every resize, until the scene is destroyed
  followScreenSize(app, scene, layout);

  return scene;
}
