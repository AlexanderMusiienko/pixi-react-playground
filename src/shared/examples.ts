/**
 * The game examples you can switch between with the tabs at the top of the
 * page. Both sides read this list: React draws one tab per entry, and the
 * game (game/examples.ts) maps each id to the scene it builds.
 *
 * To add an example: add an entry here, and TypeScript will point you to
 * game/examples.ts, where the new id still needs a scene.
 */
export const EXAMPLES = [
  { id: "main", label: "Main scene" },
  { id: "solar", label: "Solar system" },
  { id: "ui", label: "UI basics" },
  { id: "ticker", label: "Ticker" },
  { id: "sine", label: "Sine wave" },
] as const;

/** "main" | "solar" | "ui" | "ticker" | "sine", worked out from the list above */
export type ExampleId = (typeof EXAMPLES)[number]["id"];
