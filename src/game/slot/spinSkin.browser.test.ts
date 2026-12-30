import { FillGradient, Graphics } from "pixi.js";
import { describe, expect, it, vi } from "vitest";

import type { ButtonState } from "@/game/elements/stateButton.ts";
import { createSpinSkin } from "@/game/slot/spinSkin.ts";

const STATES: ButtonState[] = ["idle", "hover", "pressed", "disabled"];

/**
 * The parts of the skin, by where createSpinSkin puts them: the shadow and
 * the "top" (rim, one face per state, gloss) that sinks when pressed.
 */
function parts() {
  const skin = createSpinSkin();
  const [shadow, top] = skin.view.children;
  if (!(shadow instanceof Graphics) || !top) throw new Error("Unexpected skin");
  const [ring, ...rest] = top.children;
  const gloss = rest.pop();
  return { skin, shadow, top, ring, faces: rest, gloss };
}

describe("Spin button skin", () => {
  it("has one face per state and shows only the current one", () => {
    const { skin, faces } = parts();
    expect(faces).toHaveLength(STATES.length);

    for (const [index, state] of STATES.entries()) {
      skin.apply(state);
      const visible = faces.map((face) => face.visible);
      // Faces are added in the same order as STATES
      expect(visible).toEqual(STATES.map((_, i) => i === index));
    }
  });

  it("grows a little on hover", () => {
    const { skin } = parts();
    expect(skin.apply("idle").scale).toBe(1);
    expect(skin.apply("hover").scale).toBeGreaterThan(1);
  });

  it("sinks the top and the label when pressed", () => {
    const { skin, top } = parts();
    const idle = skin.apply("idle");
    expect(top.y).toBe(0);

    const pressed = skin.apply("pressed");
    expect(top.y).toBeGreaterThan(0);
    // The label moves down with the face, by the same amount
    expect(pressed.labelY - idle.labelY).toBe(top.y);
  });

  it("dims the shine while disabled", () => {
    const { skin, gloss } = parts();
    skin.apply("disabled");
    expect(gloss?.alpha).toBeLessThan(1);
    skin.apply("idle");
    expect(gloss?.alpha).toBe(1);
  });

  it("frees its gradients when destroyed", () => {
    const destroy = vi.spyOn(FillGradient.prototype, "destroy");
    const { skin } = parts();
    skin.view.destroy({ children: true });
    // The rim's gradient and one per face
    expect(destroy).toHaveBeenCalledTimes(1 + STATES.length);
    destroy.mockRestore();
  });
});
