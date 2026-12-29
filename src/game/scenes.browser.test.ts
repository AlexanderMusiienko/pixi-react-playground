import type { Application } from "pixi.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { SCENES } from "@/game/examples.ts";
import type { ExampleId } from "@/shared/examples.ts";
import { createTestApp, nextFrames } from "@/test/pixiApp.ts";

let app: Application;

beforeAll(async () => {
  app = await createTestApp();
});

afterAll(() => app.destroy(true, { children: true }));

const ids = Object.keys(SCENES) as ExampleId[];

/**
 * A smoke test for every tab: it builds, it draws a few frames (and a
 * resize) without throwing, and once destroyed it has unhooked everything
 * it hooked onto the app. A forgotten `ticker.remove` or `renderer.off`
 * would keep a destroyed scene running (and in memory) after switching tabs.
 */
describe.each(ids)("scene %s", (id) => {
  it("builds, runs and cleans up after itself", async () => {
    const errors: unknown[] = [];
    const onError = (event: ErrorEvent) => errors.push(event.error);
    window.addEventListener("error", onError);

    const tickersBefore = app.ticker.count;
    const resizeBefore = app.renderer.listenerCount("resize");

    const scene = SCENES[id](app, { onBuild: () => {} });
    app.stage.addChild(scene);
    await nextFrames(5);

    // Phones turn round: the layout code must cope with a new shape
    app.renderer.resize(720, 1280);
    await nextFrames(2);
    app.renderer.resize(1280, 720);

    scene.destroy({ children: true });
    await nextFrames(2);
    window.removeEventListener("error", onError);

    expect(errors).toEqual([]);
    expect(app.stage.children).not.toContain(scene);
    expect(app.ticker.count).toBe(tickersBefore);
    expect(app.renderer.listenerCount("resize")).toBe(resizeBefore);
  });
});
