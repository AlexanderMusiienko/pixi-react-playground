# Pixi PET

A pet project for learning PixiJS v8, with a React UI around the game.

```bash
npm install
npm run dev      # dev server with hot reload
npm run build    # lint, type check and production build
```

## Folder structure

```
public/assets/          Images and sounds, served as-is (loaded by game/assets.ts)
src/
  main.tsx              Entry point: mounts React into index.html
  app/                  Root React component that wires everything together
  components/           React components, one folder each (.tsx + its .css)
    Hud/                HTML overlay with the score
    PixiCanvas/         Hosts the Pixi game inside React
  game/                 Everything PixiJS. No React imports in here.
    startGame.ts        Creates the Pixi Application and the scene
    config.ts           Numbers and colours that tune the game
    assets.ts           Files to preload, with their aliases
    scenes/             Full screens (main scene, later: menu, slot reels, ...)
    elements/           Reusable display objects (button, grid, cube, ...)
  services/             Side effects behind a small API (sound, platform hooks)
  shared/               Types used by both the React side and the game side
  styles/               Page-wide CSS
```

## Rules of thumb

- **React and Pixi meet in one place**: `components/PixiCanvas`. The game
  talks back through the callbacks in `shared/types.ts` (`GameEvents`).
- **Imports use the `@/` alias** for `src/`, e.g. `@/game/config.ts`.
  It is set in both `tsconfig.json` and `vite.config.ts`.
- **New screen?** Add a file in `game/scenes/`. **New reusable piece?**
  Add a `createSomething()` function in `game/elements/`.
- **Magic numbers** go in `game/config.ts`, not in the middle of the code.
- **New asset?** Put the file in `public/assets/` and add its alias to
  `game/assets.ts`.
