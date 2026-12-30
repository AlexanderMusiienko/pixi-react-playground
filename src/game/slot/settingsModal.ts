import gsap from "gsap";
import { BlurFilter, Container, Graphics, Rectangle, Text } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";
import { Button } from "@/game/elements/stateButton.ts";
import { createToggle } from "@/game/elements/toggle.ts";

const config = GAME_CONFIG.slotPanel;

const WIDTH = 420;
const HEIGHT = 300;

type Setting = {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
};

type ModalOptions = {
  /** What gets blurred while the modal is open: the game behind it */
  background: Container;
  settings: Setting[];
  onOpenChange?: (open: boolean) => void;
};

/**
 * The settings window: a box in the middle of the screen over a dimmed,
 * blurred game. Clicking anywhere outside the box closes it.
 *
 * How "outside" works: the dim layer covers the whole screen and listens
 * for taps. The box sits on top of it and is interactive too, so a tap on
 * the box hits the box and never reaches the dim layer. Only taps that
 * miss the box land on the dim layer, and close the modal.
 */
export function createSettingsModal({
  background,
  settings,
  onOpenChange,
}: ModalOptions) {
  const view = new Container();
  view.label = "settings-modal";
  view.visible = false;
  view.alpha = 0;
  // Open or closed as far as the player is concerned; `visible` lags
  // behind while the modal fades out
  let isOpen = false;

  const dim = new Graphics();
  dim.label = "modal-backdrop";
  dim.eventMode = "static";
  dim.on("pointertap", () => close());

  const box = new Container();
  box.eventMode = "static";
  // The whole box blocks taps, gaps between its contents included
  box.hitArea = new Rectangle(-WIDTH / 2, -HEIGHT / 2, WIDTH, HEIGHT);
  box.addChild(
    new Graphics()
      .roundRect(-WIDTH / 2, -HEIGHT / 2, WIDTH, HEIGHT, 20)
      .fill(config.frameColor)
      .stroke({ color: config.titleColor, width: 3 }),
  );

  const title = new Text({
    text: "Settings",
    style: {
      fontFamily: GAME_CONFIG.fontFamily,
      fill: config.titleColor,
      fontSize: 30,
    },
  });
  title.anchor.set(0.5);
  title.y = -HEIGHT / 2 + 40;
  box.addChild(title);

  settings.forEach((setting, i) => {
    const toggle = createToggle(setting);
    toggle.y = -40 + i * 60;
    box.addChild(toggle);
  });

  const closeButton = new Button({ label: "Close" });
  closeButton.label = "modal-close";
  closeButton.onPress(() => close());
  const closeWrap = new Container();
  closeWrap.scale.set(0.7);
  closeWrap.y = HEIGHT / 2 - 45;
  closeWrap.addChild(closeButton);
  box.addChild(closeWrap);

  view.addChild(dim, box);

  // The blur goes on the game behind the modal. Like every filter, it
  // costs a render pass per frame, so it is only there while open.
  const blur = new BlurFilter({ ...config.blur, strength: 0 });

  const fade = (open: boolean) => {
    gsap.killTweensOf([view, blur]);
    // Carries on from wherever a half-finished fade left off
    gsap.to(view, { alpha: open ? 1 : 0, duration: config.modalFade });
    gsap.to(blur, {
      strength: open ? config.blur.strength : 0,
      duration: config.modalFade,
      onComplete: () => {
        if (open) return;
        view.visible = false;
        background.filters = [];
      },
    });
  };

  const open = () => {
    if (isOpen) return;
    isOpen = true;
    view.visible = true;
    background.filters = [blur];
    fade(true);
    onOpenChange?.(true);
  };

  const close = () => {
    if (!isOpen) return;
    isOpen = false;
    fade(false);
    onOpenChange?.(false);
  };

  view.once("destroyed", () => {
    gsap.killTweensOf([view, blur]);
    blur.destroy();
  });

  return {
    view,
    open,
    close,
    get isOpen() {
      return isOpen;
    },
    /** The dim layer covers the screen; the box stays in its middle */
    layout(width: number, height: number, uiScale: number) {
      dim
        .clear()
        .rect(0, 0, width, height)
        .fill({ color: "#000000", alpha: 0.4 });
      box.position.set(width / 2, height / 2);
      box.scale.set(Math.min(uiScale * 1.2, (width * 0.9) / WIDTH));
    },
  };
}
