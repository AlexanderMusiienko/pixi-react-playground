import { BitmapText, Container, Graphics, Sprite, Text } from "pixi.js";
import type { Application, Renderer, Texture, Ticker } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";
import { createButton } from "@/game/elements/button.ts";
import { followScreenSize } from "@/game/layout.ts";
import { playSound } from "@/services/sound.ts";

const {
  coinCount,
  coinRadius,
  minScale,
  maxScale,
  minSpeed,
  maxSpeed,
  maxSpin,
  hud: hudConfig,
} = GAME_CONFIG.coinRain;

/** A random number between min and max */
const random = (min: number, max: number) => min + Math.random() * (max - min);

/**
 * One falling coin. Besides the sprite it keeps its own speed and spin, and
 * its x as a fraction of the screen width (0 = left edge, 1 = right edge),
 * so the coins spread out again when the window is resized.
 */
type Coin = {
  sprite: Sprite;
  speed: number;
  spin: number;
  xRatio: number;
};

/** What createScene returns: the display tree plus the two hooks it needs */
type CoinRainScene = {
  view: Container;
  /** Moves everything one frame forward. deltaTime is 1 at 60 fps. */
  update: (deltaTime: number) => void;
  /** Fits the scene to a screen of this size */
  layout: (width: number, height: number) => void;
};

/**
 * Draws one coin and bakes it into a texture, so all 50 sprites can share it.
 * Fifty Sprites with one texture are much cheaper than fifty Graphics: the
 * GPU draws them all in a single batch.
 */
function createCoinTexture(renderer: Renderer): Texture {
  const drawing = new Container();

  const coin = new Graphics()
    .circle(0, 0, coinRadius)
    .fill("#f5c542")
    .stroke({ color: "#b8860b", width: 4 })
    .circle(0, 0, coinRadius - 7)
    .stroke({ color: "#d4a017", width: 2 });

  // The "$" makes the rotation visible; a plain circle looks the same at
  // every angle
  const sign = new Text({
    text: "$",
    style: {
      fontFamily: GAME_CONFIG.fontFamily,
      fontSize: coinRadius * 1.3,
      fontWeight: "bold",
      fill: "#9a6b00",
    },
  });
  sign.anchor.set(0.5);

  drawing.addChild(coin, sign);

  // Resolution 2 keeps the coin sharp when it is scaled up a little
  const texture = renderer.generateTexture({ target: drawing, resolution: 2 });

  // The drawing was only needed to make the texture
  drawing.destroy({ children: true });

  return texture;
}

/**
 * The coin rain itself, with no knowledge of the ticker or window events:
 * whoever owns it calls update() every frame and layout() on every resize.
 * That keeps the scene easy to test and to reuse.
 */
function createScene(renderer: Renderer): CoinRainScene {
  const view = new Container();
  const texture = createCoinTexture(renderer);

  let screenWidth = 0;
  let screenHeight = 0;
  let paused = false;
  let collected = 0;

  // ----- Coins -----

  const coinLayer = new Container();
  const coins: Coin[] = [];

  /** Puts a coin back above the top edge with a fresh x, speed and spin */
  const respawn = (coin: Coin, startY: number) => {
    coin.xRatio = Math.random();
    coin.speed = random(minSpeed, maxSpeed);
    coin.spin = random(-maxSpin, maxSpin);
    coin.sprite.scale.set(random(minScale, maxScale));
    coin.sprite.x = coin.xRatio * screenWidth;
    coin.sprite.y = startY;
  };

  for (let i = 0; i < coinCount; i++) {
    const sprite = new Sprite(texture);
    // Rotate around the middle of the coin, not its top-left corner
    sprite.anchor.set(0.5);
    coinLayer.addChild(sprite);
    coins.push({ sprite, speed: 0, spin: 0, xRatio: 0 });
  }

  // ----- HUD -----

  const hud = new Container();

  // Redrawn in layout(), because its width follows the screen
  const hudBackground = new Graphics();

  // BitmapText: the counter changes often, and BitmapText only rearranges
  // glyphs it has already drawn instead of rendering a new texture each time
  const counter = new BitmapText({
    text: "",
    style: {
      fontFamily: GAME_CONFIG.fontFamily,
      fontSize: hudConfig.counterFontSize,
      fill: hudConfig.counterColor,
    },
  });
  counter.anchor.set(0.5);

  // Width the counter may use; set in layout()
  let counterSpace = Infinity;

  const showCount = () => {
    counter.text = `Coins: ${collected}`;
    // Shrink the text if it no longer fits (it grows as the number does)
    counter.scale.set(1);
    counter.scale.set(Math.min(1, counterSpace / counter.width));
  };
  showCount();

  // A button made of Graphics + Text (see createButton)
  const pauseButton = createButton("Pause");
  pauseButton.on("pointertap", () => {
    playSound("sfx-press");
    paused = !paused;
    pauseButton.setLabel(paused ? "Resume" : "Pause");
  });

  hud.addChild(hudBackground, counter, pauseButton);

  // Coins first, so they fall behind the HUD
  view.addChild(coinLayer, hud);

  // The texture belongs to this scene (not to Assets), so free it with it
  view.once("destroyed", () => texture.destroy(true));

  // ----- The three hooks -----

  const update = (deltaTime: number) => {
    if (paused) return;

    for (const coin of coins) {
      const { sprite } = coin;

      // Multiplying by deltaTime keeps the speed the same at any frame rate
      sprite.y += coin.speed * deltaTime;
      sprite.rotation += coin.spin * deltaTime;

      // Object pooling: a coin that has left the screen isn't destroyed and
      // replaced with a new one. The same sprite simply goes back to the top.
      // Creating and destroying objects every frame makes work for the
      // garbage collector, which shows up as stutter.
      if (sprite.y - sprite.height / 2 > screenHeight) {
        respawn(coin, -sprite.height / 2);
        collected++;
        showCount();
      }
    }
  };

  let firstLayout = true;

  const layout = (width: number, height: number) => {
    screenWidth = width;
    screenHeight = height;

    // Spread the coins over the new width, keeping each one's place
    for (const coin of coins) coin.sprite.x = coin.xRatio * width;

    if (firstLayout) {
      firstLayout = false;
      // Start the coins at random heights above the screen, so they arrive
      // one by one instead of as a single row
      for (const coin of coins) respawn(coin, random(-height, 0));
    }

    hudBackground
      .clear()
      .rect(0, 0, width, hudConfig.height)
      .fill({ color: hudConfig.color, alpha: hudConfig.alpha });

    const middle = hudConfig.height / 2;

    // The button sits on the right. Its position is its centre.
    const buttonLeft = width - hudConfig.padding - GAME_CONFIG.button.width;
    pauseButton.position.set(buttonLeft + GAME_CONFIG.button.width / 2, middle);

    // The counter is centred in the space left between the title and the
    // button, and shrinks if that space gets too narrow (on a phone, say)
    const spaceLeft = hudConfig.leftInset;
    const spaceRight = buttonLeft - hudConfig.padding;
    counter.position.set((spaceLeft + spaceRight) / 2, middle);
    counterSpace = spaceRight - spaceLeft;
    showCount();
  };

  return { view, update, layout };
}

/**
 * The tab's entry point: builds the scene and connects its hooks to the app,
 * update() to the ticker and layout() to window resizes.
 */
export function createCoinRainScene(app: Application) {
  const scene = createScene(app.renderer);
  const tick = (ticker: Ticker) => scene.update(ticker.deltaTime);
  app.ticker.add(tick);
  scene.view.once("destroyed", () => app.ticker?.remove(tick));

  // Calls layout() now and on every resize, until the view is destroyed
  followScreenSize(app, scene.view, scene.layout);
  return scene.view;
}
