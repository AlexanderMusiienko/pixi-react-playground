import { useState } from "react";

import { Breadcrumbs } from "@/components/Breadcrumbs/Breadcrumbs.tsx";
import { ExampleTabs } from "@/components/ExampleTabs/ExampleTabs.tsx";
import { GroupOverview } from "@/components/GroupOverview/GroupOverview.tsx";
import { Hud } from "@/components/Hud/Hud.tsx";
import { PixiCanvas } from "@/components/PixiCanvas/PixiCanvas.tsx";
import { isExample } from "@/shared/examples.ts";
import type { PageId } from "@/shared/examples.ts";

import "./App.css";

/**
 * The root React component. It owns the UI state and wires the game to the
 * HTML around it: the tabs and breadcrumbs pick the page, the game reports
 * events, React stores them and re-renders.
 */
export function App() {
  const [page, setPage] = useState<PageId>("main");
  const [rounds, setRounds] = useState(0);
  const [bunnies, setBunnies] = useState(0);

  return (
    <div className="app">
      <ExampleTabs active={page} onSelect={setPage} />
      <Breadcrumbs page={page} onSelect={setPage} />
      <div className="app__stage">
        {/* The canvas stays mounted on every page, so the Pixi app keeps
            running; a group's overview just shows no scene */}
        <PixiCanvas
          example={isExample(page) ? page : null}
          onBuild={(count) => {
            setRounds((r) => r + 1);
            setBunnies(count);
          }}
        />
        {isExample(page) ? (
          <Hud score={page === "main" ? { rounds, bunnies } : undefined} />
        ) : (
          <GroupOverview group={page} onSelect={setPage} />
        )}
      </div>
    </div>
  );
}
