import gsap from "gsap";
import { Container, Graphics, Sprite } from "pixi.js";
import type { Spritesheet, Texture } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";

const config = GAME_CONFIG.slotPanel;
const { columns, rows, cell, gap, padding, symbolSize } = config.reels;

/** The atlas icons the reels show */
export const SYMBOLS = [
  "icon-star",
  "icon-heart",
  "icon-gem",
  "icon-bell",
  "icon-cherry",
  "icon-seven",
  "icon-crown",
  "icon-clover",
] as const;

type SymbolName = (typeof SYMBOLS)[number];

/** Width and height of the reels with their frame, in design pixels */
export const REELS_SIZE = {
  width: columns * cell + (columns - 1) * gap + padding * 2,
  height: rows * cell + padding * 2,
};

const randomSymbol = (): SymbolName =>
  SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)] ?? "icon-star";

/**
 * One reel: a column of symbols that scrolls down and wraps round.
 *
 * It has one more sprite than the rows it shows, so while it moves there is
 * always a symbol coming in at the top as one leaves at the bottom. The
 * whole movement is one number, `offset` (how far the reel has scrolled, in
 * pixels). Every frame each sprite's y is worked out from it, wrapping
 * round the reel's length. When a sprite wraps back to the top it gets a
 * new random symbol: that's what makes the reel look endless.
 */
class Reel {
  readonly view = new Container();
  private readonly sprites: Sprite[] = [];
  private readonly names: SymbolName[] = [];
  /** How many times each sprite has wrapped round, to spot a new wrap */
  private readonly laps: number[] = [];
  private readonly texture: (name: SymbolName) => Texture;
  /** Scrolled distance in pixels; gsap tweens it during a spin */
  offset = 0;

  /** The length of one full turn: every sprite, one cell each */
  private readonly length = (rows + 1) * cell;

  constructor(texture: (name: SymbolName) => Texture) {
    this.texture = texture;
    for (let i = 0; i <= rows; i++) {
      const name = randomSymbol();
      const sprite = new Sprite(texture(name));
      sprite.anchor.set(0.5);
      sprite.scale.set(symbolSize / sprite.texture.width);
      sprite.x = cell / 2;
      this.sprites.push(sprite);
      this.names.push(name);
      this.laps.push(0);
      this.view.addChild(sprite);
    }
    this.place();
  }

  /** Puts every sprite where `offset` says; called on every tween update */
  place = () => {
    for (const [i, sprite] of this.sprites.entries()) {
      const travelled = i * cell + this.offset;
      const lap = Math.floor(travelled / this.length);
      if (lap !== this.laps[i]) {
        this.laps[i] = lap;
        const name = randomSymbol();
        this.names[i] = name;
        sprite.texture = this.texture(name);
      }
      // Wrapped into 0..length, then one cell up: the extra sprite waits
      // above the visible rows, ready to scroll in
      const y = travelled - lap * this.length - cell;
      sprite.y = y + cell / 2;
    }
  };

  /** The symbols now showing, top to bottom */
  visible(): SymbolName[] {
    return this.sprites
      .map((sprite, i) => ({ y: sprite.y, name: this.names[i] ?? "icon-star" }))
      .filter(({ y }) => y > 0 && y < rows * cell)
      .toSorted((a, b) => a.y - b.y)
      .map(({ name }) => name);
  }
}

/**
 * The reels inside a frame. Their window is a mask: symbols that scroll
 * above or below it are cut off, as if they went round a drum.
 *
 * The view's position is its top-left corner; its size is REELS_SIZE.
 */
export function createReels(atlas: Spritesheet) {
  const view = new Container();
  view.label = "reels";

  const texture = (name: SymbolName): Texture => {
    const found = atlas.textures[name];
    if (!found) throw new Error(`No frame "${name}" in the atlas`);
    return found;
  };

  const frame = new Graphics()
    .roundRect(0, 0, REELS_SIZE.width, REELS_SIZE.height, 18)
    .fill(config.frameColor)
    .stroke({ color: config.titleColor, width: 3, alpha: 0.6 });

  // A darker cell behind each reel, so the columns read as separate drums
  const cells = new Graphics();
  const reelX = (i: number) => padding + i * (cell + gap);
  for (let i = 0; i < columns; i++) {
    cells.roundRect(reelX(i), padding, cell, rows * cell, 10);
  }
  cells.fill(config.cellColor);

  const strip = new Container();
  strip.position.set(0, padding);
  const reels = Array.from({ length: columns }, (_, i) => {
    const reel = new Reel(texture);
    reel.view.x = reelX(i);
    strip.addChild(reel.view);
    return reel;
  });

  // The mask is the same shape as the cells: one window per reel. Drawn in
  // white, but never shown: Pixi uses it only as a stencil.
  const mask = new Graphics();
  for (let i = 0; i < columns; i++) {
    mask.rect(reelX(i), padding, cell, rows * cell);
  }
  mask.fill("#ffffff");
  strip.mask = mask;

  view.addChild(frame, cells, strip, mask);

  /**
   * Spins every reel and resolves, once the last one stops, with the
   * symbols showing: one row per array, top to bottom.
   */
  const spin = (fast: boolean): Promise<SymbolName[][]> => {
    const speed = fast ? config.reels.fast : config.reels.normal;
    return new Promise((resolve) => {
      reels.forEach((reel, i) => {
        // Whole cells only, so every reel stops with its symbols in the rows
        const distance = (speed.symbols + i * speed.extraPerReel) * cell;
        gsap.to(reel, {
          offset: reel.offset + distance,
          duration: speed.duration + i * speed.extraTime,
          // "back" overshoots: the reel winds up a little before it goes,
          // and bounces past its stop before it settles
          ease: "back.inOut(1.1)",
          onUpdate: reel.place,
          onComplete:
            i === reels.length - 1
              ? () =>
                  resolve(
                    Array.from({ length: rows }, (_, row) =>
                      reels.map((r) => r.visible()[row] ?? "icon-star"),
                    ),
                  )
              : undefined,
        });
      });
    });
  };

  // A tween keeps a reel alive and would keep calling place() on it
  view.once("destroyed", () => gsap.killTweensOf(reels));

  return { view, spin };
}
