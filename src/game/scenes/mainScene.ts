import { Container } from "pixi.js";
import type { Application } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";
import { createBunnyGrid } from "@/game/elements/bunnyGrid.ts";
import { createSpinningCube } from "@/game/elements/spinningCube.ts";
import { createStartButton } from "@/game/elements/startButton.ts";
import { fitToScreen, followScreenSize } from "@/game/layout.ts";
import { playSound } from "@/services/sound.ts";
import type { GameEvents } from "@/shared/types.ts";

const { cubeSize, grid: gridConfig } = GAME_CONFIG;

/**
 * A "Start Game" button in front of a spinning 3D cube. Pressing the button
 * draws a fresh grid of bunnies under it. Everything stays centred on screen.
 */
export function createMainScene(app: Application, events: GameEvents) {
  const scene = new Container();

  const startButton = createStartButton();
  const grid = createBunnyGrid();

  // The grid starts just under the button. The button's anchor is 0.5, so
  // its bottom edge is half its height below y = 0.
  grid.view.y = startButton.height / 2 + gridConfig.gapAbove;

  // Everything the layout should measure. The cube stays out of it, so the
  // empty space around the cube doesn't push the layout around.
  const content = new Container();
  content.addChild(startButton, grid.view);

  scene.addChild(createSpinningCube(app, cubeSize), content);

  // Centre the content, and shrink it if it doesn't fit the screen
  const fit = (width: number, height: number) =>
    fitToScreen(scene, content, width, height);

  startButton.onPress.connect(() => {
    playSound("sfx-press");
    grid.build();
    events.onBuild(grid.view.children.length);
    fit(app.screen.width, app.screen.height);
  });

  // Lays the scene out now and on every resize, and stops listening to
  // resizes once this scene is destroyed (when you switch tabs)
  followScreenSize(app, scene, fit);

  return scene;
}
