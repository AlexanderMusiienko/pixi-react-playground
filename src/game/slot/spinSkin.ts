import { Container, FillGradient, Graphics } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";
import type { ButtonState, CustomSkin } from "@/game/elements/stateButton.ts";

const { circleRadius } = GAME_CONFIG.stateButton;
const { faces, rim } = GAME_CONFIG.slotPanel.spinLook;

/** A gradient from `top` to `bottom`, stretched over whatever it fills */
const vertical = (top: string, bottom: string) =>
  new FillGradient({
    type: "linear",
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
    colorStops: [
      { offset: 0, color: top },
      { offset: 1, color: bottom },
    ],
    textureSpace: "local",
  });

/**
 * The Spin button's look, for the Button class's `skin` option: a glossy
 * candy-coloured face in a gold rim, with a shadow under it.
 *
 * Each state has its own face, drawn once; changing state only shows a
 * different one. Pressed pushes the face down onto the shadow, like a real
 * arcade button. Drawn the same size as the atlas circle button, so the
 * Button's round hit area fits it.
 */
export function createSpinSkin(): CustomSkin {
  const view = new Container();
  const r = circleRadius;
  const gradients: FillGradient[] = [];
  const gradient = (top: string, bottom: string) => {
    const made = vertical(top, bottom);
    gradients.push(made);
    return made;
  };

  // The dark edge the button stands on: it shows below the face as depth
  const shadow = new Graphics()
    .circle(0, 6, r)
    .fill({ color: "#000000", alpha: 0.45 });

  // The gold rim
  const ring = new Graphics()
    .circle(0, 0, r)
    .fill(gradient(rim.top, rim.bottom))
    .circle(0, 0, r - 2)
    .stroke({ color: rim.shine, width: 1.5, alpha: 0.8 });

  // One face per state, each a gradient disc inside the rim
  const face = (state: ButtonState) =>
    new Graphics()
      .circle(0, 0, r - 6)
      .fill(gradient(faces[state].top, faces[state].bottom))
      .stroke({ color: "#000000", width: 2, alpha: 0.25 });
  const stateFaces: Record<ButtonState, Graphics> = {
    idle: face("idle"),
    hover: face("hover"),
    pressed: face("pressed"),
    disabled: face("disabled"),
  };

  // The shine: a pale crescent across the top half, as on glass or candy
  const gloss = new Graphics()
    .ellipse(0, -r * 0.42, r * 0.62, r * 0.3)
    .fill({ color: "#ffffff", alpha: 0.28 });

  // Rim, face and gloss move together when the button is pressed
  const top = new Container();
  top.addChild(ring, ...Object.values(stateFaces), gloss);
  view.addChild(shadow, top);

  view.once("destroyed", () => {
    for (const made of gradients) made.destroy();
  });

  return {
    view,
    apply: (state) => {
      for (const [name, graphic] of Object.entries(stateFaces)) {
        graphic.visible = name === state;
      }
      const pressed = state === "pressed";
      // Pressed: the top sinks onto its shadow
      top.y = pressed ? 4 : 0;
      gloss.alpha = state === "disabled" ? 0.4 : 1;
      return {
        scale: state === "hover" ? 1.04 : 1,
        labelY: pressed ? 16 : 12,
      };
    },
  };
}
