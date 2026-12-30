import gsap from "gsap";
import { BlurFilter, Container, FillGradient, Graphics } from "pixi.js";
import type { FillInput } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";
import type { ButtonState, CustomSkin } from "@/game/elements/stateButton.ts";

const { circleRadius } = GAME_CONFIG.stateButton;
const look = GAME_CONFIG.slotPanel.gearLook;

/**
 * A gradient from the top-left corner to the bottom-right one: as if the
 * light comes from the top left, which is what makes the shapes look 3D.
 */
const diagonal = (from: string, to: string) =>
  new FillGradient({
    type: "linear",
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
    colorStops: [
      { offset: 0, color: from },
      { offset: 1, color: to },
    ],
    textureSpace: "local",
  });

/**
 * The outline of a gear with `teeth` teeth, as a list of points. Each tooth
 * is a trapezoid: wider at the root than at the tip, like a real gear's.
 */
function gearPoints(teeth: number, outer: number, root: number): number[] {
  const points: number[] = [];
  const step = (Math.PI * 2) / teeth;
  // Where, within one step, the tooth's sides start and end
  const corners: [number, number][] = [
    [0, root],
    [0.18, outer],
    [0.42, outer],
    [0.6, root],
  ];
  for (let tooth = 0; tooth < teeth; tooth++) {
    for (const [at, radius] of corners) {
      const angle = (tooth + at) * step;
      points.push(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
  }
  return points;
}

/** A soft round shadow: a circle blurred at its edge */
function softShadow(color: string, alpha: number) {
  const shadow = new Graphics()
    .circle(0, 0, circleRadius - 4)
    .fill({ color, alpha });
  shadow.filters = [new BlurFilter({ strength: 8, quality: 3 })];
  return shadow;
}

/**
 * The settings button's look, for the Button class's `skin` option: a soft
 * 3D ("neumorphic") disc with an 8-tooth gear on it.
 *
 * Neumorphism fakes depth with two shadows instead of one: a dark one
 * towards the bottom right and a light one towards the top left. Together
 * they make the disc look raised out of the background. Pressed, the
 * shadows go and the disc's gradient flips, so it looks pushed in.
 *
 * Hovering turns the gear gold and rotates it by one tooth.
 */
export function createGearSkin(): CustomSkin {
  const view = new Container();
  const r = circleRadius;

  const raised = diagonal(look.surface.light, look.surface.dark);
  const sunken = diagonal(look.surface.dark, look.surface.light);
  const silver = diagonal(look.gear.light, look.gear.dark);
  const gold = diagonal(look.hoverGear.light, look.hoverGear.dark);

  // The two shadows, shifted in opposite directions
  const dark = softShadow(look.shadow, 1);
  dark.position.set(8, 8);
  const light = softShadow(look.highlight, 0.6);
  light.position.set(-7, -7);

  const disc = new Graphics();
  const drawDisc = (fill: FillGradient) =>
    disc
      .clear()
      .circle(0, 0, r)
      .fill(fill)
      // A faint light edge, where the light from the top left catches it
      .circle(0, 0, r - 1)
      .stroke({ color: look.highlight, width: 1.5, alpha: 0.5 });

  // The gear, embossed: a dark copy below-right and a light copy
  // above-left of it give its edges the same soft depth as the disc
  const outline = gearPoints(8, 26, 19);
  const gearShape = (fill: FillInput) =>
    new Graphics().poly(outline).fill(fill).circle(0, 0, 8).cut();
  const gear = new Container();
  const gearShadow = gearShape({ color: look.shadow, alpha: 0.8 });
  gearShadow.position.set(2, 2);
  const gearLight = gearShape({ color: look.highlight, alpha: 0.9 });
  gearLight.position.set(-1.5, -1.5);
  const silverGear = gearShape(silver);
  const goldGear = gearShape(gold);
  gear.addChild(gearShadow, gearLight, silverGear, goldGear);

  view.addChild(dark, light, disc, gear);

  view.once("destroyed", () => {
    gsap.killTweensOf(gear);
    for (const made of [raised, sunken, silver, gold]) made.destroy();
  });

  let shown: ButtonState | undefined;
  return {
    view,
    apply: (state) => {
      const pressed = state === "pressed";
      dark.visible = !pressed;
      light.visible = !pressed;
      drawDisc(pressed ? sunken : raised);

      const hot = state === "hover" || pressed;
      goldGear.visible = hot;
      silverGear.visible = !hot;
      view.alpha = state === "disabled" ? 0.5 : 1;

      // Hovering on: the gear turns on by one tooth, with a little bounce
      if (state === "hover" && shown === "idle") {
        gsap.to(gear, {
          rotation: `+=${Math.PI / 4}`,
          duration: 0.45,
          ease: "back.out(2)",
        });
      }
      shown = state;
      // Pressed: a little smaller, as if pushed into the surface
      return { scale: pressed ? 0.95 : 1, labelY: 0 };
    },
  };
}
