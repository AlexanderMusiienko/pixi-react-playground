import { useState } from "react";

import { ExampleTabs } from "@/components/ExampleTabs/ExampleTabs.tsx";
import { Hud } from "@/components/Hud/Hud.tsx";
import { PixiCanvas } from "@/components/PixiCanvas/PixiCanvas.tsx";
import type { ExampleId } from "@/shared/examples.ts";

import "./App.css";

/**
 * The root React component. It owns the UI state and wires the game to the
 * HTML around it: the tabs pick the example, the game reports events, React
 * stores them and re-renders.
 */
export function App() {
  const [example, setExample] = useState<ExampleId>("main");
  const [rounds, setRounds] = useState(0);
  const [bunnies, setBunnies] = useState(0);

  return (
    <div className="app">
      <ExampleTabs active={example} onSelect={setExample} />
      <div className="app__stage">
        <PixiCanvas
          example={example}
          onBuild={(count) => {
            setRounds((r) => r + 1);
            setBunnies(count);
          }}
        />
        <Hud score={example === "main" ? { rounds, bunnies } : undefined} />
      </div>
    </div>
  );
}
