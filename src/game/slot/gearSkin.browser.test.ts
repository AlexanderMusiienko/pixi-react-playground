import { FillGradient } from "pixi.js";
import { describe, expect, it, vi } from "vitest";

import { createGearSkin } from "@/game/slot/gearSkin.ts";

/**
 * The parts of the skin, in the order createGearSkin adds them: the dark
 * and light shadows, the disc, and the gear (whose last two children are
 * the silver and the gold gear).
 */
function parts() {
  const skin = createGearSkin();
  const [dark, light, disc, gear] = skin.view.children;
  if (!dark || !light || !disc || !gear) throw new Error("Unexpected skin");
  const [silver, gold] = gear.children.slice(-2);
  if (!silver || !gold) throw new Error("Unexpected gear");
  return { skin, dark, light, gear, silver, gold };
}

describe("Settings gear skin", () => {
  it("stands out of the surface with two shadows when idle", () => {
    const { skin, dark, light, silver, gold } = parts();
    expect(skin.apply("idle").scale).toBe(1);
    expect(dark.visible && light.visible).toBe(true);
    expect(silver.visible).toBe(true);
    expect(gold.visible).toBe(false);
  });

  it("turns the gear gold and rotates it on hover", async () => {
    const { skin, gear, gold } = parts();
    skin.apply("idle");
    skin.apply("hover");
    expect(gold.visible).toBe(true);
    await expect.poll(() => gear.rotation).toBeGreaterThan(0);
  });

  it("looks pushed in while pressed", () => {
    const { skin, dark, light } = parts();
    const look = skin.apply("pressed");
    expect(look.scale).toBeLessThan(1);
    expect(dark.visible || light.visible).toBe(false);
  });

  it("fades while disabled", () => {
    const { skin } = parts();
    skin.apply("disabled");
    expect(skin.view.alpha).toBeLessThan(1);
  });

  it("frees its gradients when destroyed", () => {
    const destroy = vi.spyOn(FillGradient.prototype, "destroy");
    const { skin } = parts();
    skin.view.destroy({ children: true });
    // Raised and sunken disc, silver and gold gear
    expect(destroy).toHaveBeenCalledTimes(4);
    destroy.mockRestore();
  });
});
