import { Container, Graphics } from "pixi.js";
import type { Application, Ticker } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";
import { fitBoxToScreen, followScreenSize } from "@/game/layout.ts";

const {
  sunRadius,
  planetRadius,
  moonRadius,
  planetOrbit,
  moonOrbit,
  planetOrbitSpeed,
  moonOrbitSpeed,
  planetSpinSpeed,
  colors,
} = GAME_CONFIG.solarSystem;

/**
 * A sun, a planet circling it and a moon circling the planet, built only from
 * nested containers. Nothing here computes a circle with sin/cos: each body
 * sits at a fixed distance from its parent, and turning the parent carries
 * the body around in a circle.
 *
 * The tree looks like this (every child moves and turns with its parent):
 *
 *   scene              centred on screen
 *   ├─ sun
 *   └─ planetOrbit     turns → carries everything below around the sun
 *      └─ planetSystem sits planetOrbit px from the sun
 *         ├─ planet    spins on its own axis (only the planet)
 *         └─ moonOrbit turns → carries the moon around the planet
 *            └─ moon   sits moonOrbit px from the planet
 */
export function createSolarSystemScene(app: Application) {
  const scene = new Container();

  // The orbit lines are just decoration, so they live outside the turning
  // containers and stay still
  const orbitLines = new Graphics()
    .circle(0, 0, planetOrbit)
    .stroke({ color: colors.orbit, alpha: 0.3, width: 1 });

  const sun = new Graphics().circle(0, 0, sunRadius).fill(colors.sun);

  // An empty container at the sun's centre. It draws nothing; it only exists
  // to be turned. Its children turn around ITS origin, which is the sun.
  const planetOrbitContainer = new Container();

  // Everything that travels together with the planet: the planet itself and
  // its moon's orbit. Moving this one container moves both.
  const planetSystem = new Container();
  planetSystem.x = planetOrbit;

  // The spot shows the planet spinning; a plain circle looks the same at
  // any angle
  const planet = new Graphics()
    .circle(0, 0, planetRadius)
    .fill(colors.planet)
    .circle(planetRadius * 0.4, 0, planetRadius * 0.3)
    .fill(colors.planetSpot);

  const moonOrbitLine = new Graphics()
    .circle(0, 0, moonOrbit)
    .stroke({ color: colors.orbit, alpha: 0.3, width: 1 });

  // Same trick one level down: an empty container at the planet's centre
  // that turns, with the moon at a fixed distance from it
  const moonOrbitContainer = new Container();
  const moon = new Graphics().circle(0, 0, moonRadius).fill(colors.moon);
  moon.x = moonOrbit;

  // Build the tree from the inside out
  moonOrbitContainer.addChild(moon);
  planetSystem.addChild(moonOrbitLine, planet, moonOrbitContainer);
  planetOrbitContainer.addChild(planetSystem);
  scene.addChild(orbitLines, sun, planetOrbitContainer);

  const animate = (ticker: Ticker) => {
    // deltaTime is 1 at 60 fps and 2 at 30 fps, so speed doesn't depend on
    // the frame rate
    const dt = ticker.deltaTime;

    planetOrbitContainer.rotation += planetOrbitSpeed * dt;
    moonOrbitContainer.rotation += moonOrbitSpeed * dt;
    // Turning `planet` (not `planetSystem`) spins only the planet. Turning
    // `planetSystem` would also swing the moon's orbit around.
    planet.rotation += planetSpinSpeed * dt;
  };

  app.ticker.add(animate);
  // The ticker outlives this scene, so unhook from it when the tab changes
  scene.once("destroyed", () => app.ticker?.remove(animate));

  // The farthest the moon ever gets from the sun. The size is known up
  // front, so there is no need to measure bounds, which would change every
  // frame as the bodies move.
  const radius = planetOrbit + moonOrbit + moonRadius;
  const box = { x: -radius, y: -radius, width: radius * 2, height: radius * 2 };

  followScreenSize(app, scene, (width, height) =>
    fitBoxToScreen(scene, box, width, height),
  );

  return scene;
}
