import { Container, Graphics, Text } from "pixi.js";

import { GAME_CONFIG } from "@/game/config.ts";

const { color, alpha, radius, titleColor, textColor } = GAME_CONFIG.panel;

/** A panel container that also knows its own size (see createPanel) */
export type Panel = Container & { panelWidth: number; panelHeight: number };

type PanelOptions = {
  title: string;
  /** One short line under the title saying what to try */
  hint: string;
  width: number;
  height: number;
};

/**
 * An empty panel: a dim rounded rectangle with a title and a hint at the
 * top. Demos draw their content inside it, below `GAME_CONFIG.panel.contentTop`.
 *
 * The panel remembers the size it was made with. Its `width` and `height`
 * would also count any child poking out of it, so layouts use `panelWidth`
 * and `panelHeight` instead (see followPanelLayout).
 */
export function createPanel({
  title,
  hint,
  width,
  height,
}: PanelOptions): Panel {
  const panel = new Container();

  const background = new Graphics()
    .roundRect(0, 0, width, height, radius)
    .fill({ color, alpha });

  const style = {
    fontFamily: GAME_CONFIG.fontFamily,
    fill: textColor,
    fontSize: 16,
    align: "center",
    wordWrap: true,
    wordWrapWidth: width - 30,
  } as const;

  const titleText = new Text({
    text: title,
    style: { ...style, fill: titleColor, fontSize: 20, fontWeight: "bold" },
  });
  titleText.anchor.set(0.5, 0);
  titleText.position.set(width / 2, 14);

  const hintText = new Text({ text: hint, style });
  hintText.anchor.set(0.5, 0);
  hintText.position.set(width / 2, 44);

  panel.addChild(background, titleText, hintText);
  return Object.assign(panel, { panelWidth: width, panelHeight: height });
}
