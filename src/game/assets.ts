/**
 * The files in public/assets that load before the game starts. Each alias is
 * the name the rest of the code uses for its file.
 */
export const assets = [
  { alias: "bunny", src: "assets/bunny.png" },
  // A texture atlas: one PNG holding many pictures, plus a JSON file that
  // says where each one is. Loading the JSON gives a Spritesheet; Assets
  // fetches the PNG it names by itself. Made by tools/make-atlas.py.
  { alias: "ui-atlas", src: "assets/atlas/ui-atlas.json" },
  // Fonts load like any other asset. `family` is the name to use in a text
  // style's fontFamily; `weights` says which fontWeight this file is. Each
  // weight is its own file, because a pixel font can't be made bold by
  // smearing the pixels: the bold letters are drawn separately.
  {
    alias: "font-pixelify",
    src: "assets/fonts/PixelifySans-Regular.ttf",
    data: { family: "Pixelify Sans", weights: ["normal"] },
  },
  {
    alias: "font-pixelify-bold",
    src: "assets/fonts/PixelifySans-Bold.ttf",
    data: { family: "Pixelify Sans", weights: ["bold"] },
  },
] as const;

/**
 * Sound files. They are not in the list above: browsers only allow audio
 * after the player has clicked or pressed a key, so services/sound.ts loads
 * them on the first click instead of at startup.
 */
export const sounds = [
  { alias: "sfx-press", src: "assets/sounds/sfx-press.wav" },
] as const;

/** Every sound alias, as a type, so a typo like "sfx-pres" is a compile error */
export type SoundAlias = (typeof sounds)[number]["alias"];
