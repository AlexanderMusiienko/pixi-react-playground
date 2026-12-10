import { findGroup } from "@/shared/examples.ts";
import type { GroupId, PageId } from "@/shared/examples.ts";

import "./GroupOverview.css";

type GroupOverviewProps = {
  group: GroupId;
  onSelect: (page: PageId) => void;
};

/** A group's own page: one card per example in it */
export function GroupOverview({ group, onSelect }: GroupOverviewProps) {
  const entry = findGroup(group);
  if (!entry) return null;

  return (
    <div className="group-overview">
      <h2>{entry.label}</h2>
      <ul>
        {entry.children.map(({ id, label, description }) => (
          <li key={id}>
            <button type="button" onClick={() => onSelect(id)}>
              <strong>{label}</strong>
              <span>{description}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
