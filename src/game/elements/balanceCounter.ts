import gsap from "gsap";
import { BitmapText, Container, Text } from "pixi.js";
import type { Application, Ticker } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";

const { start, winInterval, maxWin, rollDuration, textColor, captionColor } =
  GAME_CONFIG.uiBasics.balance;

/** 1234.5 → "$1,234.50" */
const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const formatMoney = (value: number) => money.format(value);

/**
 * A balance that wins a random amount every few seconds and rolls up to it,
 * shown twice: once with Text and once with BitmapText, to compare them.
 *
 * - Text draws the string with the browser's canvas 2D API into its own
 *   texture, and uploads that texture to the GPU again on every change.
 *   Any font, any style, but changing it every frame costs something.
 * - BitmapText draws each character from a shared atlas of pre-drawn glyphs
 *   (a "bitmap font"). Changing the text only moves quads around, which is
 *   why slot games use it for counters that change every frame.
 *
 * Its top-left corner is at (0, 0).
 */
export function createBalanceCounter(app: Application) {
  const counter = new Container();

  const caption = (text: string, y: number) => {
    const label = new Text({
      text,
      style: {
        fontFamily: GAME_CONFIG.fontFamily,
        fill: captionColor,
        fontSize: 16,
      },
    });
    label.y = y;
    return label;
  };

  const valueStyle = {
    fontFamily: GAME_CONFIG.fontFamily,
    fill: textColor,
    fontSize: 40,
    fontWeight: "bold",
  } as const;

  const textValue = new Text({ text: "", style: valueStyle });
  textValue.y = 24;

  // Given a style instead of an installed font name, BitmapText builds the
  // bitmap font for that style on the fly the first time it needs it, and
  // adds characters to its atlas as new ones appear
  const bitmapValue = new BitmapText({ text: "", style: valueStyle });
  bitmapValue.y = 124;

  counter.addChild(
    caption("Text", 0),
    textValue,
    caption("BitmapText", 100),
    bitmapValue,
  );

  // gsap animates plain objects too, not only display objects. It tweens
  // `shown.balance`, and onUpdate copies the number into both labels.
  const shown = { balance: start };
  let target = start;

  const render = () => {
    const text = formatMoney(shown.balance);
    textValue.text = text;
    bitmapValue.text = text;
  };

  let sinceLastWin = 0;

  const update = (ticker: Ticker) => {
    sinceLastWin += ticker.deltaMS / 1000;
    if (sinceLastWin < winInterval) return;
    sinceLastWin = 0;

    // Whole cents, so the counter never shows a rounding error
    target += Math.round(Math.random() * maxWin * 100) / 100;
    gsap.to(shown, {
      balance: target,
      duration: rollDuration,
      ease: "power2.out",
      onUpdate: render,
      // A new win replaces a roll that is still running, instead of both
      // fighting over the same number
      overwrite: true,
    });
  };

  render();
  app.ticker.add(update);

  counter.once("destroyed", () => {
    app.ticker?.remove(update);
    // Otherwise gsap would keep calling render() on destroyed labels
    gsap.killTweensOf(shown);
  });

  return counter;
}
