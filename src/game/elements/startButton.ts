import { FancyButton } from "@pixi/ui";
import { Graphics, Text } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";

/** A rounded button drawn with Graphics, with a colour for each state */
export function createStartButton(label = "Start Game") {
  const { width, height, radius, colors, textColor } = GAME_CONFIG.startButton;

  const view = (color: string) =>
    new Graphics().roundRect(0, 0, width, height, radius).fill(color);

  return new FancyButton({
    defaultView: view(colors.default),
    hoverView: view(colors.hover),
    pressedView: view(colors.pressed),
    text: new Text({
      text: label,
      style: {
        fontFamily: GAME_CONFIG.fontFamily,
        fill: textColor,
        fontSize: 22,
        fontWeight: "bold",
      },
    }),
    anchor: 0.5,
    animations: {
      hover: { props: { scale: { x: 1.05, y: 1.05 } }, duration: 100 },
      pressed: { props: { scale: { x: 0.95, y: 0.95 } }, duration: 100 },
    },
  });
}
