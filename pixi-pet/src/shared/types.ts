/**
 * Types used by both sides: the React UI (src/app, src/components) and the
 * Pixi game (src/game). Keeping them here stops either side importing the
 * other's internals.
 */

/** Callbacks the game uses to tell the UI what happened */
export type GameEvents = {
  /** Called after each new grid, with the number of bunnies in it */
  onBuild: (bunnyCount: number) => void;
};
