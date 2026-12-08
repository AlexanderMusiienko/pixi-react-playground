import { Container } from "pixi.js";
import type { Application } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";
import { createBalanceCounter } from "@/game/elements/balanceCounter.ts";
import { createButton } from "@/game/elements/button.ts";
import { createColorGrid } from "@/game/elements/colorGrid.ts";
import { fitBoxToScreen, followScreenSize } from "@/game/layout.ts";
import { playSound } from "@/services/sound.ts";

const { button: buttonConfig, uiBasics } = GAME_CONFIG;
const { gap, colorGrid: gridConfig, balance: balanceConfig } = uiBasics;

/**
 * Two hand-made buttons. The first shows and hides a grid of colour-changing
 * cells, the second a balance counter drawn with Text and with BitmapText.
 *
 * Layout (each button sits above the panel it controls):
 *
 *   [ Grid button ]      [ Balance button ]
 *   ┌───────────┐        ┌───────────┐
 *   │   grid    │        │  balance  │
 *   └───────────┘        └───────────┘
 */
export function createUiBasicsScene(app: Application) {
  const scene = new Container();

  const gridSize = gridConfig.columns * gridConfig.cellSize;
  const panelsTop = buttonConfig.height + gap;
  const balanceX = gridSize + gap * 2;

  const grid = createColorGrid(app);
  grid.position.set(0, panelsTop);

  const balance = createBalanceCounter(app);
  balance.position.set(balanceX, panelsTop);

  // Buttons are positioned by their centre (see createButton)
  const gridButton = createButton("Colour grid");
  gridButton.position.set(gridSize / 2, buttonConfig.height / 2);

  const balanceButton = createButton("Balance");
  balanceButton.position.set(
    balanceX + balanceConfig.width / 2,
    buttonConfig.height / 2,
  );

  // `visible = false` skips drawing the object and its children, but keeps
  // them alive, so showing them again is instant and keeps their state
  // (the balance keeps counting while hidden)
  grid.visible = false;
  balance.visible = false;

  gridButton.on("pointertap", () => {
    playSound("sfx-press");
    grid.visible = !grid.visible;
  });
  balanceButton.on("pointertap", () => {
    playSound("sfx-press");
    balance.visible = !balance.visible;
  });

  scene.addChild(grid, balance, gridButton, balanceButton);

  // The full layout's size is known up front. Using it, instead of measuring
  // the bounds, keeps the buttons from jumping when a panel appears.
  const box = {
    x: 0,
    y: 0,
    width: balanceX + balanceConfig.width,
    height: panelsTop + gridSize,
  };

  followScreenSize(app, scene, (width, height) =>
    fitBoxToScreen(scene, box, width, height),
  );

  return scene;
}
