import { AnimatedSprite, Container, Text } from "pixi.js";
import type { Application } from "pixi.js";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { GAME_CONFIG } from "@/game/config.ts";
import { Button } from "@/game/elements/stateButton.ts";
import { createSlotControlPanelScene } from "@/game/scenes/slotControlPanelScene.ts";
import { createTestApp, nextFrames, pointer } from "@/test/pixiApp.ts";

let app: Application;
let scene: Container;

beforeAll(async () => {
  app = await createTestApp(1280, 720);
});

afterEach(() => scene.destroy({ children: true }));

/** A child anywhere in the scene, found by its label */
function find<T extends Container>(
  label: string,
  type: abstract new (...args: never[]) => T,
): T {
  const child = scene.getChildByLabel(label, true);
  if (!(child instanceof type)) throw new Error(`No ${label} in the scene`);
  return child;
}

/** Clicks the middle of a display object with real pointer events */
function click(target: Container) {
  const { x, y } = target.getGlobalPosition();
  pointer(app, "pointermove", x, y);
  pointer(app, "pointerdown", x, y);
  pointer(app, "pointerup", x, y);
}

async function start() {
  scene = createSlotControlPanelScene(app);
  app.stage.addChild(scene);
  // Positions for hit testing are worked out while drawing
  await nextFrames(2);
}

describe("Slot Control Panel", () => {
  it("takes the bet, locks Spin and turns the coin while spinning", async () => {
    await start();
    const spin = find("spin-button", Button);
    const coin = find("spin-coin", AnimatedSprite);
    const balance = find("balance-text", Text);
    const start10 = `Balance: ${GAME_CONFIG.slotPanel.startBalance - 10}`;

    click(spin);
    expect(spin.state).toBe("disabled");
    expect(coin.playing).toBe(true);
    expect(balance.text).toBe(start10);

    // A second press mid-spin is ignored
    click(spin);
    expect(balance.text).toBe(start10);

    // expect.poll re-checks until it passes (or times out): the reels
    // take a moment to stop
    await expect.poll(() => spin.state, { timeout: 5000 }).not.toBe("disabled");
    expect(coin.playing).toBe(false);
  });

  it("steps the bet with − and +, but not during a spin", async () => {
    await start();
    const betText = find("bet-text", Text);
    click(find("bet-plus", Button));
    expect(betText.text).toBe("Bet 20");
    click(find("bet-minus", Button));
    click(find("bet-minus", Button));
    expect(betText.text).toBe("Bet 5");

    click(find("spin-button", Button));
    expect(find("bet-plus", Button).state).toBe("disabled");
  });

  it("opens settings over a blur and closes on a click outside", async () => {
    await start();
    const modal = find("settings-modal", Container);
    click(find("settings-button", Button));
    expect(modal.visible).toBe(true);
    expect(scene.children[0]?.filters).toHaveLength(1);

    // A click on the box itself keeps it open
    pointer(app, "pointerdown", 640, 360);
    pointer(app, "pointerup", 640, 360);
    await nextFrames(20);
    expect(modal.visible).toBe(true);

    // A click in the corner, outside the box, closes it
    pointer(app, "pointermove", 20, 20);
    pointer(app, "pointerdown", 20, 20);
    pointer(app, "pointerup", 20, 20);
    await expect.poll(() => modal.visible).toBe(false);
    expect(scene.children[0]?.filters).toHaveLength(0);
  });

  it("removes its keyboard listener when destroyed", async () => {
    await start();
    const spin = find("spin-button", Button);
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "Space" }));
    expect(spin.state).toBe("disabled");

    scene.destroy({ children: true });
    // After destroy, a key press must not reach the old scene (it would
    // throw on destroyed objects)
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "Space" }));
    // afterEach destroys again; give it a fresh scene to destroy
    await start();
  });
});
