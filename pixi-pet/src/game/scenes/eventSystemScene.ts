import {
  Assets,
  Container,
  Graphics,
  Point,
  Rectangle,
  Sprite,
  Text,
} from "pixi.js";
import type { Application, FederatedPointerEvent } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";
import { createPanel } from "@/game/elements/panel.ts";
import { createToggle } from "@/game/elements/toggle.ts";
import { followPanelLayout } from "@/game/layout.ts";
import { playSound } from "@/services/sound.ts";

const {
  panelWidth,
  panelHeight,
  gap,
  textColor,
  bunnyScale,
  hoverTint,
  dragAlpha,
  levelColors,
} = GAME_CONFIG.eventSystem;

/** Where the content of a panel starts, below its title and hint */
const { contentTop } = GAME_CONFIG.panel;

const textStyle = {
  fontFamily: GAME_CONFIG.fontFamily,
  fill: textColor,
  fontSize: 16,
  align: "center",
  wordWrap: true,
  wordWrapWidth: panelWidth - 30,
} as const;

/** A number kept between min and max */
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/**
 * 1. Hover and click. A sprite only gets pointer events once its eventMode
 * is "static" (or "dynamic"). The default, "passive", skips it when Pixi
 * looks for what is under the pointer.
 */
function createHoverDemo() {
  const panel = createPanel({
    title: "Hover and click",
    hint: "Hover to tint the bunny, click it to count",
    width: panelWidth,
    height: panelHeight,
  });

  const bunny = new Sprite(Assets.get("bunny"));
  bunny.anchor.set(0.5);
  bunny.scale.set(bunnyScale);
  bunny.position.set(panelWidth / 2, 230);
  bunny.eventMode = "static";
  bunny.cursor = "pointer";

  // tint multiplies every pixel by a colour. White ("#ffffff") leaves the
  // texture as it is, so it's the "no tint" value.
  bunny.on("pointerover", () => (bunny.tint = hoverTint));
  bunny.on("pointerout", () => (bunny.tint = "#ffffff"));

  const counter = new Text({ text: "", style: { ...textStyle, fontSize: 24 } });
  counter.anchor.set(0.5);
  counter.position.set(panelWidth / 2, 380);

  let clicks = 0;
  const showClicks = () => (counter.text = `Clicks: ${clicks}`);
  showClicks();

  // pointertap fires when the pointer goes down and up on the same object,
  // so it works for both a mouse click and a finger tap
  bunny.on("pointertap", () => {
    playSound("sfx-press");
    clicks++;
    showClicks();
  });

  panel.addChild(bunny, counter);
  return panel;
}

/**
 * 2. Drag and drop. pointermove only reaches an object while the pointer is
 * over it, and a fast drag easily slips off the bunny. So while dragging we
 * listen on the stage instead, which (with hitArea = the whole screen) gets
 * every move. The listener exists only during a drag: it is added on
 * pointerdown and removed again on pointerup / pointerupoutside.
 */
function createDragDemo(app: Application) {
  const panel = createPanel({
    title: "Drag and drop",
    hint: "Drag the bunny around the panel",
    width: panelWidth,
    height: panelHeight,
  });

  const bunny = new Sprite(Assets.get("bunny"));
  bunny.anchor.set(0.5);
  bunny.scale.set(bunnyScale);
  bunny.position.set(panelWidth / 2, (contentTop + panelHeight) / 2);
  bunny.eventMode = "static";
  bunny.cursor = "grab";

  panel.addChild(bunny);

  const { stage } = app;

  // The stage is a plain Container: it ignores the pointer and has no size
  // of its own. Make it listen everywhere on screen for as long as this tab
  // is open, and put its old settings back afterwards (other tabs share it).
  const previousEventMode = stage.eventMode;
  const previousHitArea = stage.hitArea;
  stage.eventMode = "static";
  // app.screen is updated on resize, so this stays the size of the canvas
  stage.hitArea = app.screen;

  // Where inside the bunny it was grabbed, relative to its anchor (centre).
  // Without it, the bunny's centre would jump to the pointer on the first
  // move.
  const grabOffset = new Point();

  // How far the bunny's centre may go, so it stays inside the panel
  const halfWidth = bunny.width / 2;
  const halfHeight = bunny.height / 2;
  const area = {
    left: halfWidth,
    right: panelWidth - halfWidth,
    top: contentTop + halfHeight,
    bottom: panelHeight - halfHeight,
  };

  const onDragMove = (event: FederatedPointerEvent) => {
    // event.global is in screen pixels. The panel is moved and scaled by the
    // layout, so turn the point into the panel's own coordinates first.
    const pointer = panel.toLocal(event.global);
    bunny.x = clamp(pointer.x, area.left, area.right);
    bunny.y = clamp(pointer.y, area.top, area.bottom);
  };

  const onDragEnd = () => {
    stage.off("pointermove", onDragMove);
    stage.off("pointerup", onDragEnd);
    stage.off("pointerupoutside", onDragEnd);
    bunny.alpha = 1;
    bunny.cursor = "grab";
  };

  bunny.on("pointerdown", (event) => {
    const pointer = panel.toLocal(event.global);
    grabOffset.set(pointer.x - bunny.x, pointer.y - bunny.y);
    bunny.alpha = dragAlpha;
    bunny.cursor = "grabbing";

    stage.on("pointermove", onDragMove);
    // pointerup: released anywhere on the canvas.
    // pointerupoutside: released off the canvas (outside the browser
    // window, say). Without it the bunny would stay stuck to the pointer.
    stage.on("pointerup", onDragEnd);
    stage.on("pointerupoutside", onDragEnd);
  });

  panel.once("destroyed", () => {
    // The tab can close in the middle of a drag
    onDragEnd();
    stage.eventMode = previousEventMode;
    stage.hitArea = previousHitArea;
  });

  return panel;
}

/**
 * 3. Bubbling. A click is first delivered to the deepest object under the
 * pointer (the target), then to its parent, its parent's parent, and so on
 * up to the stage. Every container on the way can listen; any of them can
 * call stopPropagation() to stop it going further up.
 */
function createBubblingDemo() {
  const panel = createPanel({
    title: "Event bubbling",
    hint: "Click a box. Details go to the console too",
    width: panelWidth,
    height: panelHeight,
  });

  // Three boxes, each inside the one before it
  const sizes = [
    { name: "outer", x: 20, y: contentTop + 10, width: 260, height: 220 },
    { name: "middle", x: 30, y: 40, width: 200, height: 160 },
    { name: "inner", x: 30, y: 40, width: 140, height: 90 },
  ];

  const boxes = sizes.map(({ name, x, y, width, height }, i) => {
    const box = new Container();
    // label is a name for debugging; Pixi shows it in DevTools too
    box.label = name;
    box.position.set(x, y);
    box.eventMode = "static";
    box.cursor = "pointer";
    // The clickable area, in the box's own coordinates. Without it Pixi
    // would test the shapes inside the box one by one.
    box.hitArea = new Rectangle(0, 0, width, height);

    const background = new Graphics()
      .roundRect(0, 0, width, height, 10)
      .fill(levelColors[i] ?? "#ffffff");

    const caption = new Text({
      text: name,
      style: { ...textStyle, fontSize: 16 },
    });
    caption.position.set(8, 6);

    box.addChild(background, caption);
    return box;
  });

  const [outer, middle, inner] = boxes;
  if (!outer || !middle || !inner) return panel;

  outer.addChild(middle);
  middle.addChild(inner);

  let stopAtMiddle = true;
  const stopToggle = createToggle({
    label: "Stop at middle",
    value: stopAtMiddle,
    onChange: (on) => {
      playSound("sfx-press");
      stopAtMiddle = on;
    },
  });
  stopToggle.position.set(panelWidth / 2, contentTop + 255);

  // What the last click did, shown under the boxes
  const log = new Text({
    text: "",
    style: { ...textStyle, fontSize: 14, align: "left" },
  });
  log.position.set(20, contentTop + 285);
  let lines: string[] = [];

  // Before bubbling there is a capture phase that goes the other way, from
  // the stage down to the target. A "...capture" listener runs in it, so
  // the outer box hears about every click inside it first: the right moment
  // to clear the log of the previous click.
  outer.on("pointertapcapture", (event) => {
    lines = [
      `global: (${Math.round(event.global.x)}, ${Math.round(event.global.y)})`,
    ];
  });

  const onTap = (event: FederatedPointerEvent) => {
    // target: the deepest box that was clicked. It's the same for every
    // listener on the way up.
    // currentTarget: the box whose listener is running right now.
    // global: the pointer position in screen pixels. The event object is
    // reused after the handlers finish, so log copies of the numbers rather
    // than the point itself.
    const target = event.target.label;
    const current = event.currentTarget.label;
    console.log(`[${current}] pointertap`, {
      target,
      currentTarget: current,
      global: { x: event.global.x, y: event.global.y },
    });
    lines.push(`currentTarget ${current} · target ${target}`);

    if (stopAtMiddle && event.currentTarget === middle) {
      // Listeners on this box still run, but the event goes no further up:
      // outer (and the stage) never get it
      event.stopPropagation();
      console.log("[middle] stopPropagation(): outer won't get this click");
      lines.push("middle: stopPropagation()", "(outer never gets this click)");
    }

    log.text = lines.join("\n");
  };

  for (const box of boxes) box.on("pointertap", onTap);

  panel.addChild(outer, stopToggle, log);
  return panel;
}

/**
 * Three panels, one per part of Pixi's event system: hover and click, drag
 * and drop, and how events bubble through containers.
 */
export function createEventSystemScene(app: Application) {
  const scene = new Container();

  const panels = [createHoverDemo(), createDragDemo(app), createBubblingDemo()];
  scene.addChild(...panels);

  followPanelLayout(app, scene, panels, gap);

  return scene;
}
