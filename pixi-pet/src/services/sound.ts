import { sound } from "@pixi/sound";

import type { AssetAlias } from "@/game/assets.ts";

/** Sound aliases from assets.ts (by convention they start with "sfx-") */
type SoundAlias = Extract<AssetAlias, `sfx-${string}`>;

/**
 * Plays a sound loaded in assets.ts. Going through this one function means
 * a mute button or volume setting can later be added in one place.
 */
export function playSound(alias: SoundAlias) {
  sound.play(alias);
}
