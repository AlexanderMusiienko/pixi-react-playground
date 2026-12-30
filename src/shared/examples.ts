/**
 * The page's menu: what the tabs at the top show, and the breadcrumbs under
 * them. Both sides read it: React draws the tabs, and the game
 * (game/examples.ts) maps each example id to the scene it builds.
 *
 * An entry is either an example (it has a scene) or a group of examples
 * (it has `children`). A group has no scene of its own; its page lists its
 * examples instead.
 *
 * To add an example: add it here (top level or inside a group), and
 * TypeScript will point you to game/examples.ts, where it still needs a scene.
 */
export const MENU = [
  { id: "main", label: "Main scene" },
  {
    id: "basics",
    label: "Pixi basics",
    children: [
      {
        id: "solar",
        label: "Solar system",
        description: "Nested containers: a moon around a planet around a sun",
      },
      {
        id: "ui",
        label: "UI basics",
        description: "A hand-made button, a colour grid, Text vs BitmapText",
      },
      {
        id: "ticker",
        label: "Ticker",
        description: "Rotation with and without deltaTime, at 60 and 30 FPS",
      },
      {
        id: "sine",
        label: "Sine wave",
        description: "Movement worked out from the time since the start",
      },
      {
        id: "coins",
        label: "Coin rain",
        description: "50 pooled sprites, a HUD and a layout that resizes",
      },
    ],
  },
  {
    id: "interactivity",
    label: "Interactivity, UI, and Responsiveness",
    children: [
      {
        id: "events",
        label: "Event System",
        description: "Hover and click, drag and drop, and how events bubble",
      },
      {
        id: "hitarea",
        label: "Hit area and Button State",
        description:
          "Custom hit areas, and a button with idle, hover, pressed and disabled looks",
      },
      {
        id: "sprites",
        label: "Spritesheets and AnimatedSprite",
        description:
          "One texture atlas for icons and buttons, and a spinning coin",
      },
      {
        id: "layout",
        label: "Adaptive Layout",
        description:
          "Fit any screen: scaling, edge-anchored HUD, portrait, safe area",
      },
      {
        id: "effects",
        label: "Masks, filters, blend modes",
        description:
          "A masked window, a spotlight, a blurred modal, a glow and greyed-out buttons",
      },
    ],
  },
  {
    id: "projects",
    label: "Mini-projects",
    children: [
      {
        id: "slotpanel",
        label: "Slot Control Panel",
        description:
          "Masked reels, a HUD with bet and spin, and a blurred settings modal",
      },
    ],
  },
] as const;

type MenuEntry = (typeof MENU)[number];
/** The entries that have children */
type GroupEntry = Extract<MenuEntry, { children: unknown }>;
/** Top-level examples plus every group's examples */
type ExampleEntry =
  | Exclude<MenuEntry, GroupEntry>
  | GroupEntry["children"][number];

/** Every id that has a scene: "main" | "solar" | ... | "coins" */
export type ExampleId = ExampleEntry["id"];
/** Every group id: "basics" | "interactivity" */
export type GroupId = GroupEntry["id"];
/** Anything the page can show: an example, or a group's overview */
export type PageId = ExampleId | GroupId;

/** One step of the breadcrumb trail */
export type Crumb = { id: PageId; label: string };

/**
 * The trail from the top of the menu down to `page`, for the breadcrumbs:
 * ["Pixi basics", "Ticker"] for the ticker, just ["Main scene"] for main.
 */
export function getTrail(page: PageId): Crumb[] {
  for (const entry of MENU) {
    if (entry.id === page) return [{ id: entry.id, label: entry.label }];
    if ("children" in entry) {
      const child = entry.children.find((c) => c.id === page);
      if (child) {
        return [
          { id: entry.id, label: entry.label },
          { id: child.id, label: child.label },
        ];
      }
    }
  }
  return [];
}

/** The group with this id, or undefined if `page` isn't a group */
export function findGroup(page: PageId): GroupEntry | undefined {
  return MENU.find(
    (entry): entry is GroupEntry => "children" in entry && entry.id === page,
  );
}

/** True when `page` is an example with a scene (not a group's overview) */
export function isExample(page: PageId): page is ExampleId {
  return findGroup(page) === undefined;
}
