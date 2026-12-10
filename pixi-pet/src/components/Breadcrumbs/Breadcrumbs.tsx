import { getTrail } from "@/shared/examples.ts";
import type { PageId } from "@/shared/examples.ts";

import "./Breadcrumbs.css";

type BreadcrumbsProps = {
  page: PageId;
  onSelect: (page: PageId) => void;
};

/**
 * "Pixi basics › Ticker": where the current page sits in the menu. Every
 * step but the last is a link back up; the last one is the page you're on.
 */
export function Breadcrumbs({ page, onSelect }: BreadcrumbsProps) {
  const trail = getTrail(page);

  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <ol>
        {trail.map((crumb, i) => {
          const isLast = i === trail.length - 1;
          return (
            <li key={crumb.id}>
              {isLast ? (
                // aria-current tells screen readers this is the current page
                <span aria-current="page">{crumb.label}</span>
              ) : (
                <button type="button" onClick={() => onSelect(crumb.id)}>
                  {crumb.label}
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
