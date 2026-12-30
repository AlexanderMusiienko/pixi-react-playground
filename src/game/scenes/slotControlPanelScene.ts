import gsap from "gsap";
import { Assets, Container, FillGradient, Graphics, Text } from "pixi.js";
import type { Application, Spritesheet } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";
import { Button } from "@/game/elements/stateButton.ts";
import { followScreenSize } from "@/game/layout.ts";
import type { Area } from "@/game/layout.ts";
import { createHud } from "@/game/slot/hud.ts";
import type { Orientation } from "@/game/slot/hud.ts";
import { REELS_SIZE, createReels } from "@/game/slot/reels.ts";
import { createSettingsModal } from "@/game/slot/settingsModal.ts";
import { SlotMachine } from "@/game/slot/slotMachine.ts";
import { insetsOn, readSafeArea } from "@/services/safeArea.ts";
import {
  isSoundEnabled,
  playSound,
  setSoundEnabled,
} from "@/services/sound.ts";

const config = GAME_CONFIG.slotPanel;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** A gear, drawn: an 8-pointed star with a hole in the middle */
function createGearIcon() {
  return new Graphics()
    .star(0, 0, 8, 26, 19)
    .fill("#ffffff")
    .circle(0, 0, 8)
    .cut();
}

/**
 * "Slot Control Panel": the first mini-project. It puts the earlier tabs
 * together into one screen:
 * - the reels sit in a mask (Masks tab), with symbols from the atlas
 *   (Spritesheets tab)
 * - the HUD uses the Button class (Hit area tab) and edge anchoring
 *   (Adaptive Layout tab)
 * - the Spin button's coin is an AnimatedSprite
 * - settings open over a blurred background (Masks, filters tab)
 *
 * Everything is placed by one function, layout(width, height), which runs
 * on every resize and picks the landscape or portrait arrangement.
 */
export function createSlotControlPanelScene(app: Application) {
  const scene = new Container();
  const atlas = Assets.get<Spritesheet>("ui-atlas");
  const machine = new SlotMachine(config);
  let fastSpin = false;

  // Everything the modal blurs sits in `game`; the modal itself sits on top
  const game = new Container();

  // ----- Background: a full-screen gradient, redrawn at each size -----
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

  // ----- World: title and reels, in design pixels, scaled to fit -----
  const world = new Container();
  const title = new Text({
    text: "LUCKY PIXI",
    style: {
      fontFamily: GAME_CONFIG.fontFamily,
      fill: config.titleColor,
      fontSize: 56,
      fontWeight: "bold",
    },
  });
  title.anchor.set(0.5);
  title.position.set(config.world.width / 2, 40);

  const reels = createReels(atlas);
  reels.view.position.set((config.world.width - REELS_SIZE.width) / 2, 90);

  // The win banner pops up over the middle of the reels, where nothing
  // can cover it, then fades away
  const banner = new Container();
  banner.position.set(
    config.world.width / 2,
    reels.view.y + REELS_SIZE.height / 2,
  );
  banner.label = "win-banner";
  banner.visible = false;
  // Kept for the tweens: after destroy, banner.scale is no longer there
  const bannerScale = banner.scale;
  const winText = new Text({
    text: "",
    style: {
      fontFamily: GAME_CONFIG.fontFamily,
      fill: config.winColor,
      fontSize: 54,
      fontWeight: "bold",
      stroke: { color: "#000000", width: 6 },
    },
  });
  winText.anchor.set(0.5);
  winText.label = "win-text";
  banner.addChild(
    new Graphics()
      .roundRect(-220, -60, 440, 120, 24)
      .fill({ color: config.panelColor, alpha: 0.88 })
      .stroke({ color: config.titleColor, width: 4 }),
    winText,
  );
  world.addChild(title, reels.view, banner);

  const showWin = (win: number) => {
    winText.text = `WIN ${win}!`;
    banner.visible = true;
    banner.alpha = 1;
    gsap.killTweensOf([banner, bannerScale]);
    // Pops in past full size and settles, stays a moment, then fades
    gsap.fromTo(
      bannerScale,
      { x: 0.3, y: 0.3 },
      { x: 1, y: 1, duration: 0.45, ease: "back.out(2)" },
    );
    gsap.to(banner, {
      alpha: 0,
      delay: 2,
      duration: 0.4,
      onComplete: () => {
        banner.visible = false;
      },
    });
  };
  const hideWin = () => {
    gsap.killTweensOf([banner, bannerScale]);
    banner.visible = false;
  };

  // ----- HUD -----
  const refresh = () => {
    hud.showBalance(machine.balance);
    hud.showBet(machine.bet, machine.canChangeBet(-1), machine.canChangeBet(1));
    hud.setSpinning(machine.spinning, machine.canSpin);
  };

  const spin = async () => {
    if (modal.isOpen || !machine.startSpin()) return;
    playSound("sfx-press");
    hideWin();
    refresh();

    const symbols = await reels.spin(fastSpin);
    // The tab may have been closed while the reels were turning
    if (scene.destroyed) return;

    const win = machine.finishSpin(symbols[1] ?? []);
    if (win > 0) showWin(win);
    refresh();
  };

  const hud = createHud(atlas, {
    onSpin: () => void spin(),
    onBet: (by) => {
      playSound("sfx-press");
      machine.changeBet(by);
      refresh();
    },
  });

  // ----- Settings button (top-right corner) and modal -----
  const settingsButton = new Button({
    label: "",
    shape: "circle",
    skin: "atlas",
  });
  settingsButton.label = "settings-button";
  const settings = new Container();
  const gear = createGearIcon();
  gear.eventMode = "none";
  settings.addChild(settingsButton, gear);

  game.addChild(background, world, hud.view, settings);

  const modal = createSettingsModal({
    background: game,
    settings: [
      {
        label: "Sound",
        value: isSoundEnabled(),
        onChange: (on) => {
          setSoundEnabled(on);
          playSound("sfx-press");
        },
      },
      {
        label: "Fast spin",
        value: fastSpin,
        onChange: (on) => {
          playSound("sfx-press");
          fastSpin = on;
        },
      },
    ],
  });
  settingsButton.onPress(() => {
    playSound("sfx-press");
    modal.open();
  });

  scene.addChild(game, modal.view);
  refresh();

  // ----- Keyboard: Space spins, Escape closes the modal -----
  // The window outlives the scene, so this listener must be removed when
  // the scene goes (see the "destroyed" handler below). Pixi removes the
  // listeners of the display objects themselves when they are destroyed.
  const onKey = (event: KeyboardEvent) => {
    if (event.code === "Escape") modal.close();
    if (event.code === "Space" && !event.repeat) {
      event.preventDefault();
      void spin();
    }
  };
  window.addEventListener("keydown", onKey);

  // ----- layout(width, height): runs now and on every resize -----
  const layout = (width: number, height: number) => {
    const orientation: Orientation = width >= height ? "landscape" : "portrait";

    background.clear().rect(0, 0, width, height).fill(gradient);

    // The safe area: the screen minus notches and the home bar
    const insets = insetsOn(app.canvas, readSafeArea());
    const safe: Area = {
      x: insets.left,
      y: insets.top,
      width: width - insets.left - insets.right,
      height: height - insets.top - insets.bottom,
    };

    // The HUD scales with the screen width, within limits
    const uiScale = clamp(
      safe.width / config.designWidth[orientation],
      config.minUiScale,
      config.maxUiScale,
    );

    // The HUD panel along the bottom
    const hudHeight = config.hudHeight[orientation] * uiScale;
    const hudArea: Area = {
      x: safe.x,
      y: safe.y + safe.height - hudHeight,
      width: safe.width,
      height: hudHeight,
    };
    hud.layout(hudArea, orientation, uiScale);

    // The world fills what's left above it, scaled to fit and centred
    const top = safe.y + config.margin * uiScale;
    const room: Area = {
      x: safe.x,
      y: top,
      width: safe.width,
      // Leave room for the Spin button poking up above the panel
      height:
        hudArea.y - top - (orientation === "portrait" ? 40 : 20) * uiScale,
    };
    const scale = Math.min(
      room.width / config.world.width,
      room.height / config.world.height,
    );
    world.scale.set(scale);
    world.position.set(
      room.x + (room.width - config.world.width * scale) / 2,
      room.y + (room.height - config.world.height * scale) / 2,
    );

    settings.scale.set(0.7 * uiScale);
    settings.position.set(
      safe.x + safe.width - 50 * uiScale,
      safe.y + 50 * uiScale,
    );

    modal.layout(width, height, uiScale);
  };
  followScreenSize(app, scene, layout);

  scene.once("destroyed", () => {
    window.removeEventListener("keydown", onKey);
    gsap.killTweensOf([banner, bannerScale]);
    gradient.destroy();
  });

  return scene;
}
