import gsap from "gsap";
import {
  AnimatedSprite,
  Container,
  FillGradient,
  Graphics,
  Text,
} from "pixi.js";
import type { Spritesheet } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";
import { Button } from "@/game/elements/stateButton.ts";
import { anchorTo } from "@/game/layout.ts";
import type { Anchor, Area } from "@/game/layout.ts";
import { createSpinSkin } from "@/game/slot/spinSkin.ts";

const config = GAME_CONFIG.slotPanel;

export type Orientation = "landscape" | "portrait";

const textStyle = {
  fontFamily: GAME_CONFIG.fontFamily,
  fill: config.textColor,
  fontSize: 24,
} as const;

/**
 * The Button grows and shrinks itself on hover and press, so to make one
 * bigger or smaller for good, put it in a wrapper and scale that
 */
function wrap(button: Button, scale: number) {
  const wrapper = new Container();
  wrapper.scale.set(scale);
  wrapper.addChild(button);
  return wrapper;
}

type HudHandlers = {
  onSpin: () => void;
  onBet: (by: -1 | 1) => void;
};

/**
 * The bottom HUD: a dark panel with the balance, the bet with − and +, and
 * the big round Spin button. The Spin button carries an AnimatedSprite
 * coin that turns while the reels spin.
 *
 * It only draws: the scene tells it what to show (`showBalance`, `showBet`,
 * `setBusy`) and hears back through the handlers.
 */
export function createHud(atlas: Spritesheet, handlers: HudHandlers) {
  const view = new Container();
  const panel = new Graphics();

  // ----- Balance -----
  const balance = new Container();
  balance.addChild(
    new Graphics()
      .roundRect(-140, -34, 280, 68, 16)
      .fill({ color: config.frameColor })
      .stroke({ color: config.titleColor, width: 2, alpha: 0.5 }),
  );
  const balanceText = new Text({ text: "", style: textStyle });
  balanceText.anchor.set(0.5);
  balanceText.label = "balance-text";
  balance.addChild(balanceText);

  // ----- Bet: [−] Bet 10 [+] -----
  const bet = new Container();
  bet.addChild(
    new Graphics()
      .roundRect(-160, -34, 320, 68, 34)
      .fill({ color: config.frameColor })
      .stroke({ color: config.titleColor, width: 2, alpha: 0.5 }),
  );
  const betText = new Text({ text: "", style: textStyle });
  betText.anchor.set(0.5);
  betText.label = "bet-text";
  const minus = new Button({ label: "−", shape: "circle", skin: "atlas" });
  const plus = new Button({ label: "+", shape: "circle", skin: "atlas" });
  minus.label = "bet-minus";
  plus.label = "bet-plus";
  minus.onPress(() => handlers.onBet(-1));
  plus.onPress(() => handlers.onBet(1));
  const minusWrap = wrap(minus, config.smallButtonScale);
  const plusWrap = wrap(plus, config.smallButtonScale);
  minusWrap.x = -118;
  plusWrap.x = 118;
  bet.addChild(betText, minusWrap, plusWrap);

  // ----- Spin -----
  const spinButton = new Button({
    label: "SPIN",
    shape: "circle",
    skin: createSpinSkin(),
    fontSize: 20,
  });
  spinButton.label = "spin-button";
  spinButton.onPress(handlers.onSpin);
  const spin = wrap(spinButton, config.spinScale);

  // A warm glow behind the button that slowly breathes while it's ready,
  // to draw the eye to the one thing to press. A radial gradient: gold in
  // the middle, see-through at the edge.
  const glowGradient = new FillGradient({
    type: "radial",
    center: { x: 0.5, y: 0.5 },
    innerRadius: 0,
    outerCenter: { x: 0.5, y: 0.5 },
    outerRadius: 0.5,
    colorStops: [
      { offset: 0.55, color: config.spinLook.glow },
      { offset: 1, color: "rgba(255, 207, 74, 0)" },
    ],
    textureSpace: "local",
  });
  const glow = new Graphics().circle(0, 0, 64).fill(glowGradient);
  glow.label = "spin-glow";
  glow.eventMode = "none";
  spin.addChildAt(glow, 0);
  const breathe = gsap.to(glow, {
    alpha: 0.25,
    duration: 1.1,
    ease: "sine.inOut",
    repeat: -1,
    yoyo: true,
  });

  // The coin icon: 8 frames from the atlas's "coin" animation. It sits
  // above the label, inside the button's wrapper but not in the button, so
  // the button's disabled tint doesn't grey it out.
  const frames = atlas.animations.coin;
  if (!frames) throw new Error('No "coin" animation in the atlas');
  const coin = new AnimatedSprite(frames);
  coin.anchor.set(0.5);
  coin.scale.set(24 / coin.texture.width);
  coin.y = -14;
  coin.animationSpeed = config.coinSpeed;
  coin.label = "spin-coin";
  // The button underneath should get the clicks, not the coin
  coin.eventMode = "none";
  spin.addChild(coin);

  view.addChild(panel, balance, bet, spin);

  view.once("destroyed", () => {
    breathe.kill();
    glowGradient.destroy();
  });

  return {
    view,
    spinButton,

    showBalance(value: number) {
      balanceText.text = `Balance: ${value}`;
    },

    /** Shows the bet, and which way it can still change */
    showBet(value: number, canLower: boolean, canRaise: boolean) {
      betText.text = `Bet ${value}`;
      minus.setEnabled(canLower);
      plus.setEnabled(canRaise);
    },

    /** While the reels spin: the coin turns and Spin can't be pressed */
    setSpinning(spinning: boolean, canSpin: boolean) {
      spinButton.setEnabled(!spinning && canSpin);
      if (spinning) coin.play();
      else coin.gotoAndStop(0);
      // The glow only invites a press when a press would work
      const ready = !spinning && canSpin;
      glow.visible = ready;
      if (ready) breathe.resume();
      else breathe.pause();
    },

    /**
     * Draws the panel across `area` (the bottom of the screen) and hangs
     * each item on its edges for this orientation
     */
    layout(area: Area, orientation: Orientation, uiScale: number) {
      panel
        .clear()
        .roundRect(area.x, area.y, area.width, area.height + 40, 24)
        .fill({ color: config.panelColor, alpha: 0.92 })
        .stroke({ color: config.titleColor, width: 2, alpha: 0.35 });

      const spots: Record<"balance" | "spin" | "bet", Anchor> =
        config.hud[orientation];
      const margin = config.margin * uiScale;
      anchorTo(balance, area, spots.balance, margin, uiScale);
      anchorTo(bet, area, spots.bet, margin, uiScale);
      // The big button: the same anchoring, at its own bigger scale
      anchorTo(spin, area, spots.spin, margin, config.spinScale * uiScale);
    },
  };
}
