import { MENU, getTrail } from "@/shared/examples.ts";
import type { PageId } from "@/shared/examples.ts";

import "./ExampleTabs.css";

type ExampleTabsProps = {
  active: PageId;
  onSelect: (page: PageId) => void;
};

/**
 * The tab bars at the top of the page. The first row has the top-level
 * entries of the menu. When the active page is inside a group (or is the
 * group itself), a second row shows that group's examples.
 *
 * It only reports what was clicked; App keeps the choice.
 */
export function ExampleTabs({ active, onSelect }: ExampleTabsProps) {
  // The first crumb is the top-level entry the active page belongs to
  const [topCrumb, childCrumb] = getTrail(active);
  const openGroup = MENU.find(
    (entry) => entry.id === topCrumb?.id && "children" in entry,
  );

  return (
    <>
      {/* role="tablist" / role="tab" / aria-selected tell screen readers
          these rows of buttons work as tabs */}
      <div className="example-tabs" role="tablist" aria-label="Sections">
        {MENU.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={id === topCrumb?.id}
            className="example-tabs__tab"
            onClick={() => onSelect(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {openGroup && "children" in openGroup && (
        <div
          className="example-tabs example-tabs--sub"
          role="tablist"
          aria-label={openGroup.label}
        >
          {openGroup.children.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={id === childCrumb?.id}
              className="example-tabs__tab"
              onClick={() => onSelect(id)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
