import gsap from "gsap";
import {
  Assets,
  Circle,
  Container,
  Graphics,
  Rectangle,
  Sprite,
  Text,
} from "pixi.js";
import type { Application } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";
import { createPanel } from "@/game/elements/panel.ts";
import { Button } from "@/game/elements/stateButton.ts";
import { createToggle } from "@/game/elements/toggle.ts";
import { followPanelLayout } from "@/game/layout.ts";
import { playSound } from "@/services/sound.ts";

const {
  gap,
  hitPanel,
  buttonPanel,
  bunnyScale,
  padding,
  circleRadius,
  hoverTint,
  outlineColor,
  textColor,
  logLines,
  clickablePanelColor,
  clickablePanelFlash,
} = GAME_CONFIG.hitAreaDemo;

const textStyle = {
  fontFamily: GAME_CONFIG.fontFamily,
  fill: textColor,
  fontSize: 16,
  align: "center",
} as const;

/** One bunny in the hit area panel, and how its clickable area is set */
type HitExample = {
  title: string;
  note: string;
  /**
   * The area that reacts to the pointer, in the bunny's own coordinates
   * (texture pixels, centred on the bunny). undefined = Pixi's default.
   */
  hitArea: Rectangle | Circle | undefined;
};

/**
 * 1. Hit areas. To find out what is under the pointer, Pixi asks each
 * interactive object "does this point touch you?". By default a Sprite says
 * yes anywhere inside its texture's rectangle, transparent corners included.
 * `hitArea` replaces that question with a shape of your choice: bigger, to
 * make a small thing easy to tap with a finger, or smaller and round, so
 * only the part that looks clickable is.
 */
function createHitAreaPanel() {
  const panel = createPanel({
    title: "Hit area",
    hint: "Hover and click each bunny. The green line is where the pointer counts",
    width: hitPanel.width,
    height: hitPanel.height,
  });

  const texture = Assets.get("bunny");
  // With anchor 0.5 the bunny's (0, 0) is its centre, so its texture covers
  // this rectangle in its own coordinates
  const textureBox = new Rectangle(
    -texture.width / 2,
    -texture.height / 2,
    texture.width,
    texture.height,
  );

  const examples: HitExample[] = [
    {
      title: "Default",
      note: "the texture's\nrectangle",
      hitArea: undefined,
    },
    {
      title: "Rectangle",
      note: `${padding} px bigger\non every side`,
      hitArea: textureBox.clone().pad(padding),
    },
    {
      title: "Circle",
      note: "only the\nbelly",
      hitArea: new Circle(0, 3, circleRadius),
    },
  ];

  // The green outlines, all shown or hidden together by the toggle
  const outlines: Graphics[] = [];
  const columnWidth = hitPanel.width / examples.length;

  examples.forEach(({ title, note, hitArea }, i) => {
    const x = columnWidth * (i + 0.5);

    // A container holds the bunny and its outline, so both share one
    // scale and the outline can be drawn in the same coordinates as hitArea
    const holder = new Container();
    holder.position.set(x, 200);
    holder.scale.set(bunnyScale);

    const bunny = new Sprite(texture);
    bunny.anchor.set(0.5);
    bunny.eventMode = "static";
    bunny.cursor = "pointer";
    // Leaving it undefined keeps the default test
    if (hitArea) bunny.hitArea = hitArea;

    // Draw exactly the shape Pixi tests. The holder scales the line too, so
    // divide the width by the scale to keep it 2 px on screen.
    const outline = new Graphics();
    if (hitArea instanceof Circle) {
      outline.circle(hitArea.x, hitArea.y, hitArea.radius);
    } else {
      const box = hitArea ?? textureBox;
      outline.rect(box.x, box.y, box.width, box.height);
    }
    outline.stroke({ color: outlineColor, width: 2 / bunnyScale });
    outlines.push(outline);

    holder.addChild(bunny, outline);

    const titleText = new Text({
      text: title,
      style: { ...textStyle, fontSize: 20, fontWeight: "bold" },
    });
    titleText.anchor.set(0.5, 0);
    titleText.position.set(x, 290);

    const noteText = new Text({ text: note, style: textStyle });
    noteText.anchor.set(0.5, 0);
    noteText.position.set(x, 318);

    const clicksText = new Text({ text: "clicks: 0", style: textStyle });
    clicksText.anchor.set(0.5, 0);
    clicksText.position.set(x, 368);

    let clicks = 0;
    bunny.on("pointerover", () => (bunny.tint = hoverTint));
    bunny.on("pointerout", () => (bunny.tint = "#ffffff"));
    bunny.on("pointertap", () => {
      playSound("sfx-press");
      clicks++;
      clicksText.text = `clicks: ${clicks}`;
    });

    panel.addChild(holder, titleText, noteText, clicksText);
  });

  const outlinesToggle = createToggle({
    label: "Show hit areas",
    value: true,
    onChange: (on) => {
      playSound("sfx-press");
      for (const outline of outlines) outline.visible = on;
    },
  });
  outlinesToggle.position.set(hitPanel.width / 2, 425);

  panel.addChild(outlinesToggle);
  return panel;
}

/** A short scrolling log: the newest line at the bottom */
function createLog(x: number, y: number) {
  const text = new Text({
    text: "",
    style: { ...textStyle, fontSize: 14, align: "left", lineHeight: 18 },
  });
  text.position.set(x, y);
  const lines: string[] = [];

  const add = (line: string) => {
    lines.push(line);
    // Keep only the last few; splice removes from the front
    if (lines.length > logLines) lines.splice(0, lines.length - logLines);
    text.text = lines.join("\n");
  };

  return { text, add };
}

/**
 * 2. The Button class and its edge cases. Everything that happens is
 * written to a log under the button, so each test scenario can be checked:
 *
 * - rapid clicks:            every click is one press, none lost or doubled
 * - release outside:         press, drag off, let go: no press
 * - disable while hovered:   hover, press D: disabled look and cursor at once
 * - disable during a press:  hold the button, press D (twice): no press
 */
function createButtonTestPanel() {
  const panel = createPanel({
    title: "Button class",
    hint: "Try fast clicks, letting go outside, and key D while hovering or holding",
    width: buttonPanel.width,
    height: buttonPanel.height,
  });
  const middle = buttonPanel.width / 2;
  const log = createLog(20, 260);

  let presses = 0;
  const button = new Button({ label: "Press me" })
    .onPress(() => {
      playSound("sfx-press");
      presses++;
      button.setLabel(`Pressed ×${presses}`);
      log.add(`press #${presses}`);
    })
    .onStateChange((state) => log.add(`state → ${state}`));
  button.position.set(middle, 140);

  // Only for the log: the Button itself handles this case
  button.on("pointerupoutside", () => log.add("released outside: no press"));

  let enabled = true;
  const setButtonEnabled = (value: boolean) => {
    // What was going on at the moment it changed
    const during = button.state === "pressed" ? " during a press" : "";
    const hovered = button.state === "hover" ? " while hovered" : "";
    enabled = value;
    button.setEnabled(value);
    log.add(`${value ? "enabled" : "disabled"}${during}${hovered}`);
  };

  const enabledToggle = createToggle({
    label: "Enabled (key D)",
    value: true,
    onChange: (on) => {
      playSound("sfx-press");
      setButtonEnabled(on);
    },
  });
  enabledToggle.position.set(middle, 215);

  // A key works while the mouse is busy over (or holding) the button,
  // which the toggle can't
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== "d" && event.key !== "D") return;
    setButtonEnabled(!enabled);
    enabledToggle.setValue(enabled);
  };
  window.addEventListener("keydown", onKey);
  panel.once("destroyed", () => window.removeEventListener("keydown", onKey));

  panel.addChild(button, enabledToggle, log.text);
  return panel;
}

/**
 * 3. A round button whose clickable circle is bigger than the drawing:
 * the green ring shows where it really reacts.
 */
function createCircleButtonPanel() {
  const panel = createPanel({
    title: "Round button",
    hint: "hitArea = new Circle(...) bigger than the drawing. Click near it",
    width: buttonPanel.width,
    height: buttonPanel.height,
  });
  const middle = buttonPanel.width / 2;
  const centreY = 220;

  // The clickable area, drawn for the demo (the button doesn't need it)
  const ring = new Graphics()
    .circle(middle, centreY, Button.circleHitRadius)
    .stroke({ color: outlineColor, width: 2, alpha: 0.8 });

  let presses = 0;
  const counter = new Text({ text: "presses: 0", style: textStyle });
  counter.anchor.set(0.5, 0);
  counter.position.set(middle, centreY + Button.circleHitRadius + 30);

  const button = new Button({ label: "Go", shape: "circle" }).onPress(() => {
    playSound("sfx-press");
    presses++;
    counter.text = `presses: ${presses}`;
  });
  button.position.set(middle, centreY);

  panel.addChild(ring, button, counter);
  return panel;
}

/**
 * 4. A button on a panel that listens for clicks too. Without care, a
 * click on the button would bubble up and "click" the panel as well. The
 * Button calls stopPropagation() on its pointer events, so only clicks on
 * the panel's empty space reach the panel.
 */
function createNestedButtonPanel() {
  const panel = createPanel({
    title: "Button in a panel",
    hint: "The panel counts its clicks. Clicking the button must not",
    width: buttonPanel.width,
    height: buttonPanel.height,
  });

  const box = { x: 20, y: 100, width: buttonPanel.width - 40, height: 250 };

  const clickablePanel = new Container();
  clickablePanel.label = "clickable panel";
  clickablePanel.position.set(box.x, box.y);
  clickablePanel.eventMode = "static";
  clickablePanel.cursor = "pointer";
  clickablePanel.hitArea = new Rectangle(0, 0, box.width, box.height);

  // White, tinted, so a click can flash it without redrawing
  const panelBackground = new Graphics()
    .roundRect(0, 0, box.width, box.height, 12)
    .fill("#ffffff");
  panelBackground.tint = clickablePanelColor;

  const caption = new Text({
    text: "clickable panel",
    style: { ...textStyle, fontSize: 14 },
  });
  caption.position.set(10, 8);

  let buttonPresses = 0;
  let panelClicks = 0;
  const counts = new Text({ text: "", style: textStyle });
  counts.anchor.set(0.5, 0);
  counts.position.set(buttonPanel.width / 2, box.y + box.height + 20);
  const showCounts = () =>
    (counts.text = `button: ${buttonPresses}   panel: ${panelClicks}`);
  showCounts();

  const button = new Button({ label: "Inner button" }).onPress(() => {
    playSound("sfx-press");
    buttonPresses++;
    showCounts();
  });
  button.position.set(box.width / 2, box.height / 2);

  const restoreColor = () => (panelBackground.tint = clickablePanelColor);

  clickablePanel.on("pointertap", () => {
    panelClicks++;
    showCounts();
    // A quick flash, so a stray panel click is easy to spot. delayedCall is
    // gsap's setTimeout, but it pauses with the rest of the animations.
    panelBackground.tint = clickablePanelFlash;
    gsap.delayedCall(0.2, restoreColor);
  });
  panel.once("destroyed", () => gsap.killTweensOf(restoreColor));

  clickablePanel.addChild(panelBackground, caption, button);
  panel.addChild(clickablePanel, counts);
  return panel;
}

/**
 * Four panels: custom hit areas, the Button class with its edge cases, a
 * round button with a bigger touch area, and a button inside a clickable
 * panel
 */
export function createHitAreaScene(app: Application) {
  const scene = new Container();

  const panels = [
    createHitAreaPanel(),
    createButtonTestPanel(),
    createCircleButtonPanel(),
    createNestedButtonPanel(),
  ];
  scene.addChild(...panels);

  followPanelLayout(app, scene, panels, gap);

  return scene;
}
