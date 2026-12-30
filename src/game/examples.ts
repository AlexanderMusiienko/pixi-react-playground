import type { Application, Container } from "pixi.js";

import { createAdaptiveLayoutScene } from "@/game/scenes/adaptiveLayoutScene.ts";
import { createCoinRainScene } from "@/game/scenes/coinRainScene.ts";
import { createEffectsScene } from "@/game/scenes/effectsScene.ts";
import { createEventSystemScene } from "@/game/scenes/eventSystemScene.ts";
import { createHitAreaScene } from "@/game/scenes/hitAreaScene.ts";
import { createMainScene } from "@/game/scenes/mainScene.ts";
import { createSineWaveScene } from "@/game/scenes/sineWaveScene.ts";
import { createSlotControlPanelScene } from "@/game/scenes/slotControlPanelScene.ts";
import { createSolarSystemScene } from "@/game/scenes/solarSystemScene.ts";
import { createSpritesheetScene } from "@/game/scenes/spritesheetScene.ts";
import { createTickerScene } from "@/game/scenes/tickerScene.ts";
import { createUiBasicsScene } from "@/game/scenes/uiBasicsScene.ts";
import type { ExampleId } from "@/shared/examples.ts";
import type { GameEvents } from "@/shared/types.ts";

/** A function that builds one example's scene, ready to add to the stage */
type SceneFactory = (app: Application, events: GameEvents) => Container;

/**
 * Which scene each tab shows. `Record<ExampleId, ...>` makes this a compile
 * error until every id in shared/examples.ts has a scene here.
 *
 * Each scene must clean up after itself when it is destroyed: anything it
 * hooked onto something longer-lived (the ticker, the renderer) is unhooked
 * in a `scene.once("destroyed", ...)` listener.
 */
export const SCENES: Record<ExampleId, SceneFactory> = {
  main: createMainScene,
  solar: createSolarSystemScene,
  ui: createUiBasicsScene,
  ticker: createTickerScene,
  sine: createSineWaveScene,
  coins: createCoinRainScene,
  events: createEventSystemScene,
  hitarea: createHitAreaScene,
  sprites: createSpritesheetScene,
  layout: createAdaptiveLayoutScene,
  effects: createEffectsScene,
  slotpanel: createSlotControlPanelScene,
};
