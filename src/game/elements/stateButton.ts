import { Assets, Circle, Container, Graphics, Sprite, Text } from "pixi.js";
import type { FederatedPointerEvent, Spritesheet } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";

const {
  width,
  height,
  radius,
  fontSize,
  circleRadius,
  touchPadding,
  textColors,
  drawn,
  atlas: atlasLooks,
} = GAME_CONFIG.stateButton;

/** The four looks a button can have */
export type ButtonState = keyof typeof textColors;

/**
 * A look of your own for a Button (see the `skin` option): a display object
 * drawn around (0, 0), and a function that shows a state on it. `apply`
 * returns how big the whole button should be in that state and where its
 * label sits, like the built-in skins decide.
 */
export type CustomSkin = {
  view: Container;
  apply: (state: ButtonState) => { scale: number; labelY: number };
};

type ButtonOptions = {
  label: string;
  /**
   * "rect": a rounded rectangle that reacts exactly where it is drawn.
   * "circle": a round button whose clickable circle is `touchPadding` px
   * bigger than the picture, so it's easy to hit with a finger.
   */
  shape?: "rect" | "circle";
  /**
   * "drawn": a Graphics shape drawn once in white and coloured with tint.
   * "atlas": a picture per state from the UI atlas.
   * Or a CustomSkin, for a one-off look like the slot's Spin button.
   */
  skin?: "drawn" | "atlas" | CustomSkin;
  /** Label size; the default suits the built-in skins */
  fontSize?: number;
};

/**
 * A button with four states (idle, hover, pressed, disabled) and a small
 * API: `onPress(handler)`, `setEnabled(boolean)` and `setLabel(string)`.
 *
 * It comes in two skins, which look different but behave the same:
 * - "drawn" (default): one white Graphics shape, coloured per state with
 *   `tint`. Changing tint is free: the shape is never redrawn.
 * - "atlas": each state is its own picture in the UI atlas
 *   (public/assets/atlas, frames "button-rect-idle" and so on). Changing
 *   state only swaps which part of the atlas the sprite shows.
 *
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

  private readonly text: Text;
  /** Shows a state's look; set up by the skin in the constructor */
  private readonly applySkin: (state: ButtonState) => void;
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

  constructor({
    label,
    shape = "rect",
    skin = "drawn",
    fontSize: labelSize = fontSize,
  }: ButtonOptions) {
    super();

    // Every skin draws around (0, 0), so the button's position is its centre
    const background =
      skin === "atlas"
        ? this.createAtlasSkin(shape)
        : skin === "drawn"
          ? this.createDrawnSkin(shape)
          : this.useCustomSkin(skin);
    this.applySkin = background.apply;

    if (shape === "circle") {
      // hitArea replaces "is the point on the picture?" with "is it in this
      // circle?", here a circle bigger than the picture. Like everything in
      // a display object, it's in the button's own coordinates.
      this.hitArea = new Circle(0, 0, Button.circleHitRadius);
    }

    this.text = new Text({
      text: label,
      style: {
        fontFamily: GAME_CONFIG.fontFamily,
        fontSize: labelSize,
        fill: "#ffffff",
      },
    });
    this.text.anchor.set(0.5);

    this.addChild(background.view, this.text);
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

  /** Shows the current state's look and label colour */
  private show() {
    this.text.style.fill = textColors[this.current];
    this.applySkin(this.current);
  }

  /** A white shape, tinted with the state's colour */
  private createDrawnSkin(shape: "rect" | "circle") {
    const view = new Graphics();
    if (shape === "circle") {
      view.circle(0, 0, circleRadius).fill("#ffffff");
    } else {
      view
        .roundRect(-width / 2, -height / 2, width, height, radius)
        .fill("#ffffff");
    }

    const apply = (state: ButtonState) => {
      view.tint = drawn[state].color;
      this.scale.set(drawn[state].scale);
    };
    return { view, apply };
  }

  /** A skin made outside the class: it says the scale and label place */
  private useCustomSkin(skin: CustomSkin) {
    const apply = (state: ButtonState) => {
      const look = skin.apply(state);
      this.scale.set(look.scale);
      this.text.y = look.labelY;
    };
    return { view: skin.view, apply };
  }

  /** A sprite that shows the state's frame from the UI atlas */
  private createAtlasSkin(shape: "rect" | "circle") {
    // The atlas is loaded at startup (assets.ts), so it's ready here. Its
    // `textures` holds one Texture per frame name in the atlas JSON.
    const atlas = Assets.get<Spritesheet>("ui-atlas");
    const frame = (state: ButtonState) => {
      const texture = atlas.textures[`button-${shape}-${state}`];
      if (!texture) throw new Error(`No button-${shape}-${state} in the atlas`);
      return texture;
    };
    const frames = {
      idle: frame("idle"),
      hover: frame("hover"),
      pressed: frame("pressed"),
      disabled: frame("disabled"),
    };

    const view = new Sprite();
    // Anchor 0.5 puts the picture's centre at (0, 0)
    view.anchor.set(0.5);

    const apply = (state: ButtonState) => {
      view.texture = frames[state];
      // The face in the picture sits lower when pressed; the label follows
      this.text.y = atlasLooks[state].textOffsetY;
      this.scale.set(atlasLooks[state].scale);
    };
    return { view, apply };
  }
}
