# Pixi PET

A pet project for learning PixiJS v8, with a React UI around the game.

```bash
npm install
npm run dev      # dev server with hot reload
npm run build    # lint, type check and production build
npm run lint     # oxlint with type information; warnings fail it too
npm run lint:fix # fixes what oxlint can fix by itself
npm test         # all tests, once (npm run test:watch to re-run on save)
npm run coverage # tests + coverage charts in coverage/chart.html
```

The browser tests need Chromium for Playwright, once per machine:
`npx playwright install chromium`.

## Folder structure

```
public/assets/          Images and sounds, served as-is (loaded by game/assets.ts)
src/
  main.tsx              Entry point: mounts React into index.html
  app/                  Root React component that wires everything together
  components/           React components, one folder each (.tsx + its .css)
    Breadcrumbs/        "Pixi basics › Ticker" trail under the tabs
    ExampleTabs/        Tab rows on top: sections, then a group's examples
    GroupOverview/      A group's own page: one card per example
    Hud/                HTML overlay with the score
    PixiCanvas/         Hosts the Pixi game inside React
  game/                 Everything PixiJS. No React imports in here.
    startGame.ts        Creates the Pixi Application and swaps scenes
    examples.ts         Which scene each tab shows
    layout.ts           Centre/fit helpers that follow the screen size
    config.ts           Numbers and colours that tune the game
    assets.ts           Files to preload, with their aliases
    scenes/             Full screens (main scene, later: menu, slot reels, ...)
    elements/           Reusable display objects (button, grid, cube, ...)
    slot/               The Slot Control Panel's parts: rules, reels, HUD, modal
  services/             Side effects behind a small API (sound, platform
                        hooks, PixiJS DevTools)
  shared/               Types used by both the React side and the game side
    examples.ts         The menu: examples and groups (id + label)
  styles/               Page-wide CSS
  test/                 Helpers for tests (a real Pixi app, pointer events)
public/assets/          Files served as they are (images, fonts, sounds)
  atlas/                ui-atlas.png + .json: icons, button states, coin frames
tools/
  make-atlas.py         Draws the atlas art and packs it (Python + Pillow)
  coverage-chart.*      Turns the coverage numbers into coverage/chart.html
```

## Rules of thumb

- **React and Pixi meet in one place**: `components/PixiCanvas`. The game
  talks back through the callbacks in `shared/types.ts` (`GameEvents`).
- **Imports use the `@/` alias** for `src/`, e.g. `@/game/config.ts`.
  It is set in both `tsconfig.json` and `vite.config.ts`.
- **New example tab?** Add it to `MENU` in `shared/examples.ts` (at the top
  level, or inside a group's `children`), write its scene in
  `game/scenes/`, and map it in `game/examples.ts`. A scene is destroyed when
  you leave its tab, so anything it hooks onto the ticker or the renderer
  must be unhooked in `scene.once("destroyed", ...)` (see `game/layout.ts`).
- **New screen?** Add a file in `game/scenes/`. **New reusable piece?**
  Add a `createSomething()` function in `game/elements/`.
- **Magic numbers** go in `game/config.ts`, not in the middle of the code.
- **New asset?** Put the file in `public/assets/` and add its alias to
  `game/assets.ts`.

## Tests

Vitest runs two kinds of tests, set up as two projects in `vite.config.ts`:

- **Unit tests**, `*.test.ts` next to the code they test: plain functions
  (layout maths, the menu), run in Node in milliseconds.
  `npm run test:unit`.
- **Integration tests**, `*.browser.test.ts`: real Pixi in a real headless
  Chromium, so WebGL, text and pointer events behave like in the game.
  `npm run test:browser`.
  - `game/scenes.browser.test.ts` opens every tab, draws a few frames,
    resizes, destroys the scene and checks that no listener was left on
    the ticker or the renderer. A new tab is tested by it automatically.
  - `game/elements/stateButton.browser.test.ts` clicks the Button with real
    pointer events: quick presses, release outside, disable mid-press,
    the circle's bigger hit area.

Keep logic you want to unit test in small functions that take what they
need as arguments (like `chooseGridColumns` in `game/layout.ts`), so a test
can call them without a canvas.
