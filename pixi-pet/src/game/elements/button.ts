import { Container, Graphics, Text } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";

const { width, height, radius, color, hoverColor, textColor, fontSize } =
  GAME_CONFIG.button;

/**
 * A button made by hand from plain Pixi pieces: a rounded rectangle with a
 * centred label on top. (startButton.ts does the same job with @pixi/ui's
 * FancyButton; this one shows what such a library does underneath.)
 *
 * Listen for clicks with `button.on("pointertap", ...)`. The button's
 * position is its centre. `button.setLabel("...")` changes its text, which
 * is handy for toggles.
 */
export function createButton(label: string) {
  const button = new Container();

  // Drawn once in white. The colour comes from `tint`, which multiplies the
  // white by any colour for free, so hovering doesn't redraw the shape.
  const background = new Graphics()
    .roundRect(0, 0, width, height, radius)
    .fill("#ffffff");
  background.tint = color;

  const text = new Text({
    text: label,
    style: {
      fontFamily: GAME_CONFIG.fontFamily,
      fill: textColor,
      fontSize,
      fontWeight: "400",
    },
  });
  // Anchor 0.5 makes the text's position its centre, so placing it at the
  // middle of the rectangle centres it, whatever the label's length
  text.anchor.set(0.5);
  text.position.set(width / 2, height / 2);

  button.addChild(background, text);

  // The pivot is the point that lands on `button.position`. Putting it in the
  // middle makes the button easy to place, and makes the press animation
  // shrink it towards its centre instead of its top-left corner.
  button.pivot.set(width / 2, height / 2);

  // Containers ignore the pointer by default. "static" turns events on for
  // something that doesn't move by itself; cursor works like CSS cursor.
  button.eventMode = "static";
  button.cursor = "pointer";

  button.on("pointerover", () => (background.tint = hoverColor));
  button.on("pointerout", () => (background.tint = color));
  button.on("pointerdown", () => button.scale.set(0.95));
  // "pointerupoutside" fires when you press, drag off the button and let go;
  // without it the button would stay small
  button.on("pointerup", () => button.scale.set(1));
  button.on("pointerupoutside", () => button.scale.set(1));

  // Object.assign adds setLabel to the Container itself, so callers still get
  // a normal display object they can position and add to the stage
  return Object.assign(button, {
    setLabel: (newLabel: string) => (text.text = newLabel),
  });
}
