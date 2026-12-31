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
  // weight is its own file: real bold letters are drawn by the type
  // designer, while a browser "faking" bold just smears the regular ones.
  // woff2 is a compressed font format, about half the size of a .ttf.
  // Fredoka's Medium cut is the normal weight here (see global.css).
  {
    alias: "font-fredoka",
    src: "assets/fonts/Fredoka-Medium.woff2",
    data: { family: "Fredoka", weights: ["normal"] },
  },
  {
    alias: "font-fredoka-bold",
    src: "assets/fonts/Fredoka-Bold.woff2",
    data: { family: "Fredoka", weights: ["bold"] },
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
