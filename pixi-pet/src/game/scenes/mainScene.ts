import { Container } from "pixi.js";
import type { Application } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";
import { createBunnyGrid } from "@/game/elements/bunnyGrid.ts";
import { createSpinningCube } from "@/game/elements/spinningCube.ts";
import { createStartButton } from "@/game/elements/startButton.ts";
import { playSound } from "@/services/sound.ts";
import type { GameEvents } from "@/shared/types.ts";

const { margin: MARGIN, cubeSize, grid: gridConfig } = GAME_CONFIG;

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

  // Centre the content, and shrink it if it doesn't fit the screen.
  // The bounds are measured each time, so the layout follows the content:
  // first just the button, then the button plus the grid.
  const fit = (width: number, height: number) => {
    const bounds = content.getLocalBounds();

    // The pivot is the point of the scene that lands on `scene.position`
    scene.pivot.set(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    scene.position.set(width / 2, height / 2);
    scene.scale.set(
      Math.min(
        1,
        width / (bounds.width + MARGIN * 2),
        height / (bounds.height + MARGIN * 2),
      ),
    );
  };

  startButton.onPress.connect(() => {
    playSound("sfx-press");
    grid.build();
    events.onBuild(grid.view.children.length);
    fit(app.screen.width, app.screen.height);
  });

  fit(app.screen.width, app.screen.height);
  app.renderer.on("resize", fit);

  return scene;
}
