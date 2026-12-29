import type { Application } from "pixi.js";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { GAME_CONFIG } from "@/game/config.ts";
import { Button } from "@/game/elements/stateButton.ts";
import { createTestApp, pointer } from "@/test/pixiApp.ts";

let app: Application;
let button: Button;
let presses: number;

// Where the button sits on the canvas, and a point well away from it
const at = { x: 300, y: 200 };
const away = { x: 50, y: 50 };

const move = (to: { x: number; y: number }) =>
  pointer(app, "pointermove", to.x, to.y);
const down = (to: { x: number; y: number }) =>
  pointer(app, "pointerdown", to.x, to.y);
const up = (to: { x: number; y: number }) =>
  pointer(app, "pointerup", to.x, to.y);

beforeAll(async () => {
  app = await createTestApp(600, 400);
});

afterAll(() => app.destroy(true, { children: true }));

const makeButton = (shape: "rect" | "circle") => {
  app.stage.removeChildren().forEach((child) => child.destroy());
  presses = 0;
  button = new Button({ label: "Test", shape }).onPress(() => presses++);
  button.position.set(at.x, at.y);
  app.stage.addChild(button);
  // Hit testing uses each object's place on screen, which Pixi works out
  // while drawing. Draw once so the button's new position counts.
  app.render();
  // Start each test with the pointer outside the button
  move(away);
};

describe("Button", () => {
  beforeEach(() => makeButton("rect"));

  it("counts a press when pressed and released on it", () => {
    move(at);
    expect(button.state).toBe("hover");
    down(at);
    expect(button.state).toBe("pressed");
    up(at);
    expect(presses).toBe(1);
    expect(button.state).toBe("hover");
  });

  it("counts every press of a quick series", () => {
    move(at);
    for (let i = 0; i < 5; i++) {
      down(at);
      up(at);
    }
    expect(presses).toBe(5);
  });

  it("does not count a press released outside it", () => {
    move(at);
    down(at);
    move(away);
    // Slid off while held: looks idle, so it's clear a release won't count
    expect(button.state).toBe("idle");
    up(away);
    expect(presses).toBe(0);
  });

  it("looks pressed again when slid back on while held", () => {
    move(at);
    down(at);
    move(away);
    move(at);
    expect(button.state).toBe("pressed");
    up(at);
    expect(presses).toBe(1);
  });

  it("ignores presses while disabled, and remembers the hover", () => {
    move(at);
    button.setEnabled(false);
    expect(button.state).toBe("disabled");
    down(at);
    up(at);
    expect(presses).toBe(0);

    // Still under the pointer, so it looks hovered straight away
    button.setEnabled(true);
    expect(button.state).toBe("hover");
  });

  it("cancels a press that was disabled half-way", () => {
    move(at);
    down(at);
    button.setEnabled(false);
    button.setEnabled(true);
    up(at);
    expect(presses).toBe(0);
  });
});

describe("Button with a circle hit area", () => {
  beforeEach(() => makeButton("circle"));

  const { circleRadius, touchPadding } = GAME_CONFIG.stateButton;

  it("reacts outside its picture, inside the padding", () => {
    // Past the drawn circle but within the bigger clickable one
    const edge = { x: at.x + circleRadius + touchPadding / 2, y: at.y };
    move(edge);
    down(edge);
    up(edge);
    expect(presses).toBe(1);
  });

  it("does not react past the padding", () => {
    const outside = { x: at.x + circleRadius + touchPadding + 5, y: at.y };
    move(outside);
    down(outside);
    up(outside);
    expect(presses).toBe(0);
  });
});
