import { useState } from "react";

import { Hud } from "@/components/Hud/Hud.tsx";
import { PixiCanvas } from "@/components/PixiCanvas/PixiCanvas.tsx";

/**
 * The root React component. It owns the UI state and wires the game to the
 * HTML overlay: the game reports events, React stores them and re-renders.
 */
export function App() {
  const [rounds, setRounds] = useState(0);
  const [bunnies, setBunnies] = useState(0);

  return (
    <>
      <PixiCanvas
        onBuild={(count) => {
          setRounds((r) => r + 1);
          setBunnies(count);
        }}
      />
      <Hud rounds={rounds} bunnies={bunnies} />
    </>
  );
}
