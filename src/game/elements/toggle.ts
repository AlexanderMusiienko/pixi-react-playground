import gsap from "gsap";
import { Container, Graphics, Rectangle, Text } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";

const {
  width,
  height,
  onColor,
  offColor,
  knobColor,
  gap,
  textColor,
  fontSize,
  duration,
} = GAME_CONFIG.toggle;

type ToggleOptions = {
  /** Text shown to the right of the switch */
  label: string;
  /** Starting state */
  value: boolean;
  /** Called with the new state each time the switch is flipped */
  onChange: (value: boolean) => void;
};

/**
 * An on/off switch like the ones in phone settings: a pill-shaped track with
 * a round knob that slides right (on) or left (off), and a label next to it.
 * Click the switch or the label to flip it.
 *
 * The toggle's position is its centre.
 */
export function createToggle({ label, value, onChange }: ToggleOptions) {
  const toggle = new Container();
  let on = value;

  // A rounded rectangle whose corner radius is half its height is a pill.
  // Drawn once in white and coloured with `tint`, like the button.
  const track = new Graphics()
    .roundRect(0, 0, width, height, height / 2)
    .fill("#ffffff");

  const knobRadius = height / 2 - 4;
  const knob = new Graphics().circle(0, 0, knobRadius).fill(knobColor);
  knob.y = height / 2;

  // Where the knob's centre sits in each state
  const knobX = (state: boolean) => (state ? width - height / 2 : height / 2);

  const text = new Text({
    text: label,
    style: { fontFamily: GAME_CONFIG.fontFamily, fill: textColor, fontSize },
  });
  // Vertically centred on the track
  text.anchor.set(0, 0.5);
  text.position.set(width + gap, height / 2);

  toggle.addChild(track, knob, text);

  // Centre the whole thing (switch + label) on the toggle's position
  toggle.pivot.set(toggle.width / 2, height / 2);

  // Jumps straight to a state, for the first draw
  const show = (state: boolean) => {
    track.tint = state ? onColor : offColor;
    knob.x = knobX(state);
  };
  show(on);

  toggle.eventMode = "static";
  toggle.cursor = "pointer";
  // By default only the drawn shapes react to the pointer, so the gap
  // between the switch and the label wouldn't. hitArea makes the whole
  // rectangle clickable (in the toggle's own coordinates).
  toggle.hitArea = new Rectangle(0, 0, toggle.width, height);

  toggle.on("pointertap", () => {
    on = !on;
    track.tint = on ? onColor : offColor;
    // Slide the knob instead of jumping. overwrite stops a half-finished
    // slide when you click quickly twice in a row.
    gsap.to(knob, {
      x: knobX(on),
      duration,
      ease: "power2.out",
      overwrite: true,
    });
    onChange(on);
  });

  // gsap would keep animating the knob after it is destroyed
  toggle.once("destroyed", () => gsap.killTweensOf(knob));

  return toggle;
}
