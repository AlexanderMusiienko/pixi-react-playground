import { Circle, Container, Graphics, Text } from "pixi.js";
import type { FederatedPointerEvent } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";

const { width, height, radius, fontSize, circleRadius, touchPadding, states } =
  GAME_CONFIG.stateButton;

/** The four looks a button can have */
export type ButtonState = keyof typeof states;

type ButtonOptions = {
  label: string;
  /**
   * "rect": a rounded rectangle that reacts exactly where it is drawn.
   * "circle": a round button whose clickable circle is `touchPadding` px
   * bigger than the drawing, so it's easy to hit with a finger.
   */
  shape?: "rect" | "circle";
};

/**
 * A button with four states (idle, hover, pressed, disabled) and a small
 * API: `onPress(handler)`, `setEnabled(boolean)` and `setLabel(string)`.
 * It extends Container, so it can be positioned and added like any other
 * display object. Its position is its centre.
 *
 * The state is never set straight from an event. Events only update two
 * facts, "is the pointer over me?" and "is the pointer held down on me?",
 * and the state is worked out from those (plus "am I enabled?") each time
 * one of them changes. That handles the tricky cases with no extra code:
 * press and slide off, and the button looks idle; slide back on while still
 * holding, and it looks pressed again.
 */
export class Button extends Container {
  /** Pixel radius of the round clickable area, for drawing it in demos */
  static readonly circleHitRadius = circleRadius + touchPadding;

  private readonly background = new Graphics();
  private readonly text: Text;
  private readonly pressHandlers: (() => void)[] = [];
  private readonly stateHandlers: ((state: ButtonState) => void)[] = [];

  private enabled = true;
  private over = false;
  private down = false;
  /**
   * True from a pointerdown on an enabled button until the release. Being
   * disabled in between cancels it, so the release then doesn't count as a
   * press even if the button was enabled again by then.
   */
  private armed = false;
  private current: ButtonState = "idle";

  constructor({ label, shape = "rect" }: ButtonOptions) {
    super();

    // Drawn in white around (0, 0), so the position is the centre; the
    // colour comes from tint, so a state change never redraws the shape
    if (shape === "circle") {
      this.background.circle(0, 0, circleRadius).fill("#ffffff");
      // hitArea replaces "is the point on the drawing?" with "is it in this
      // circle?", here a circle bigger than the drawing. Like everything in
      // a display object, it's in the button's own coordinates.
      this.hitArea = new Circle(0, 0, Button.circleHitRadius);
    } else {
      this.background
        .roundRect(-width / 2, -height / 2, width, height, radius)
        .fill("#ffffff");
    }

    this.text = new Text({
      text: label,
      style: { fontFamily: GAME_CONFIG.fontFamily, fontSize, fill: "#ffffff" },
    });
    this.text.anchor.set(0.5);

    this.addChild(this.background, this.text);
    this.show();

    this.eventMode = "static";
    this.cursor = "pointer";

    this.on("pointerover", this.handleOver);
    this.on("pointerout", this.handleOut);
    this.on("pointerdown", this.handleDown);
    this.on("pointerup", this.handleUp);
    this.on("pointerupoutside", this.handleUpOutside);
    // The button already handled the click on pointerup. Stopping the tap
    // too means a parent listening for pointertap won't hear it either.
    this.on("pointertap", (event) => event.stopPropagation());
  }

  /** The current look: "idle", "hover", "pressed" or "disabled" */
  get state(): ButtonState {
    return this.current;
  }

  /** Calls `handler` on every press (pressed and released on the button) */
  onPress(handler: () => void): this {
    this.pressHandlers.push(handler);
    return this;
  }

  /** Calls `handler` every time the state changes */
  onStateChange(handler: (state: ButtonState) => void): this {
    this.stateHandlers.push(handler);
    return this;
  }

  setEnabled(value: boolean): this {
    this.enabled = value;
    // A press in progress is cancelled. `over` is kept: the button stays
    // "static" while disabled, so it keeps track of the pointer and looks
    // hovered straight away if it's enabled again under the cursor.
    // (eventMode "none" would make Pixi skip it: no events, no cursor.)
    if (!value) {
      this.down = false;
      this.armed = false;
    }
    // Like CSS: a pointer hand while it can be clicked, a "no" sign when not
    this.cursor = value ? "pointer" : "not-allowed";
    this.update();
    return this;
  }

  setLabel(label: string): this {
    this.text.text = label;
    return this;
  }

  // Arrow functions, so `this` is the button when Pixi calls them

  private handleOver = () => {
    this.over = true;
    this.update();
  };

  private handleOut = () => {
    this.over = false;
    this.update();
  };

  private handleDown = (event: FederatedPointerEvent) => {
    // Parents (a panel the button sits on, say) don't get the press
    event.stopPropagation();
    if (!this.enabled) return;
    this.down = true;
    this.armed = true;
    this.update();
  };

  /** Released over the button: a press, if it started here */
  private handleUp = (event: FederatedPointerEvent) => {
    event.stopPropagation();
    const isPress = this.armed && this.enabled;
    this.down = false;
    this.armed = false;
    this.update();
    if (isPress) for (const handler of this.pressHandlers) handler();
  };

  /** Pressed here but released somewhere else: never a press */
  private handleUpOutside = () => {
    this.down = false;
    this.armed = false;
    this.update();
  };

  private workOutState(): ButtonState {
    if (!this.enabled) return "disabled";
    if (this.down && this.over) return "pressed";
    // Held down but slid off: looks idle, so it's clear a release here
    // won't count
    if (this.down) return "idle";
    return this.over ? "hover" : "idle";
  }

  private update() {
    const next = this.workOutState();
    if (next === this.current) return;
    this.current = next;
    this.show();
    for (const handler of this.stateHandlers) handler(next);
  }

  /** Applies the current state's look from the config */
  private show() {
    const look = states[this.current];
    this.background.tint = look.color;
    this.text.style.fill = look.textColor;
    this.scale.set(look.scale);
  }
}
