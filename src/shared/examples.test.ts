import { describe, expect, it } from "vitest";

import { MENU, findGroup, getTrail, isExample } from "@/shared/examples.ts";

describe("getTrail", () => {
  it("is one step for a top-level example", () => {
    expect(getTrail("main")).toEqual([{ id: "main", label: "Main scene" }]);
  });

  it("is the group, then the example, for an example in a group", () => {
    expect(getTrail("ticker").map((crumb) => crumb.id)).toEqual([
      "basics",
      "ticker",
    ]);
  });

  it("is one step for a group's overview", () => {
    expect(getTrail("interactivity").map((crumb) => crumb.id)).toEqual([
      "interactivity",
    ]);
  });
});

describe("findGroup and isExample", () => {
  it("tells groups and examples apart", () => {
    expect(findGroup("basics")?.label).toBe("Pixi basics");
    expect(findGroup("solar")).toBeUndefined();
    expect(isExample("solar")).toBe(true);
    expect(isExample("basics")).toBe(false);
  });
});

describe("MENU", () => {
  // Ids are used as keys (React lists, the SCENES table), so a copy-pasted
  // entry with a forgotten id change would break things quietly
  it("has no id twice", () => {
    const ids = MENU.flatMap((entry) =>
      "children" in entry
        ? [entry.id, ...entry.children.map((child) => child.id)]
        : [entry.id],
    );
    expect(new Set(ids).size).toBe(ids.length);
  });
});
