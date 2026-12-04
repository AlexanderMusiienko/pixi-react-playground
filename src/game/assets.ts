/**
 * The files in public/assets that load before the game starts. Each alias is
 * the name the rest of the code uses for its file.
 */
export const assets = [
  { alias: "bunny", src: "assets/bunny.png" },
  { alias: "sfx-press", src: "assets/sounds/sfx-press.wav" },
] as const;

/** Every alias above, as a type, so a typo like "buny" is a compile error */
export type AssetAlias = (typeof assets)[number]["alias"];
