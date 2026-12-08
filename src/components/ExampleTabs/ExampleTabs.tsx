import { EXAMPLES } from "@/shared/examples.ts";
import type { ExampleId } from "@/shared/examples.ts";

import "./ExampleTabs.css";

type ExampleTabsProps = {
  active: ExampleId;
  onSelect: (id: ExampleId) => void;
};

/**
 * The tab bar at the top of the page, one tab per game example. It only
 * reports which tab was clicked; App keeps the choice and PixiCanvas swaps
 * the scene.
 */
export function ExampleTabs({ active, onSelect }: ExampleTabsProps) {
  return (
    // role="tablist" / role="tab" / aria-selected tell screen readers this
    // row of buttons works as tabs
    <nav className="example-tabs" role="tablist" aria-label="Game examples">
      {EXAMPLES.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={id === active}
          className="example-tabs__tab"
          onClick={() => onSelect(id)}
        >
          {label}
        </button>
      ))}
    </nav>
  );
}
