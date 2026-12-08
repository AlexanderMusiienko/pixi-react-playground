import gsap from "gsap";
import { Assets, Container, Sprite } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";

const { columns: COLUMNS, rows: ROWS, cellSize: CELL_SIZE } = GAME_CONFIG.grid;

/**
 * A grid of bunny sprites. `build()` throws away the old bunnies and makes a
 * fresh grid, so it can be called again and again.
 *
 * The grid's pivot is its top-centre, so placing it at x = 0 centres it
 * horizontally under whatever sits at x = 0 above it.
 */
export function createBunnyGrid() {
  const grid = new Container();

  const build = () => {
    // Remove the previous bunnies and free them. Without destroy() the old
    // sprites would stay in memory, and without removeChildren() they would
    // keep piling up on screen. A bunny can still be popping in, so stop its
    // gsap tween first, or gsap would keep animating a destroyed sprite.
    grid.removeChildren().forEach((child) => {
      gsap.killTweensOf(child.scale);
      child.destroy();
    });

    // All sprites can share one texture: it is loaded once, in startGame.ts
    const texture = Assets.get("bunny");

    for (let i = 0; i < COLUMNS * ROWS; i++) {
      // A sprite can only have one parent and one position, so every cell
      // needs its own Sprite
      const bunny = new Sprite(texture);

      // Anchor in the middle so the pop-in animation scales from the centre
      bunny.anchor.set(0.5);
      bunny.x = (i % COLUMNS) * CELL_SIZE + CELL_SIZE / 2;
      bunny.y = Math.floor(i / COLUMNS) * CELL_SIZE + CELL_SIZE / 2;
      grid.addChild(bunny);

      // Pop each bunny in, one after another
      gsap.from(bunny.scale, {
        x: 0,
        y: 0,
        duration: 0.3,
        delay: i * 0.01,
        ease: "back.out",
      });
    }

    grid.pivot.x = (COLUMNS * CELL_SIZE) / 2;
  };

  return { view: grid, build };
}
