import { useEffect, useRef } from "react";

import { startGame } from "@/game/startGame.ts";
import type { Game } from "@/game/startGame.ts";
import type { ExampleId } from "@/shared/examples.ts";
import type { GameEvents } from "@/shared/types.ts";

import "./PixiCanvas.css";

type PixiCanvasProps = GameEvents & {
  /**
   * The example to show, or null for none. Changing it swaps the scene, not
   * the whole game.
   */
  example: ExampleId | null;
};

/**
 * A React component that owns one PixiJS game. React renders an empty <div>,
 * and the effect below starts Pixi inside it once the <div> is on the page.
 */
export function PixiCanvas({ example, onBuild }: PixiCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  // The running game, once startGame has finished (it is async)
  const gameRef = useRef<Game | null>(null);

  // Keep the latest props in refs, so the game always sees the current ones
  // without having to restart when the parent re-renders
  const onBuildRef = useRef(onBuild);
  const exampleRef = useRef(example);
  useEffect(() => {
    onBuildRef.current = onBuild;
    exampleRef.current = example;
  });

  // Start the game once, when the component mounts
  useEffect(() => {
    const host = hostRef.current!;
    let unmounted = false;

    startGame(host, { onBuild: (count) => onBuildRef.current(count) })
      .then((game) => {
        // React can unmount before Pixi finishes starting (for example when
        // you edit this file and Vite hot-reloads it). If so, stop right away.
        if (unmounted) {
          game.destroy();
          return;
        }
        gameRef.current = game;
        // The tab can change while Pixi starts, so read the latest one
        game.showExample(exampleRef.current);
      })
      // Without this, a failed start (no WebGL, an asset that won't load)
      // would vanish silently
      .catch((error: unknown) =>
        console.error("The game failed to start:", error),
      );

    // The cleanup runs when the component unmounts
    return () => {
      unmounted = true;
      gameRef.current?.destroy();
      gameRef.current = null;

      console.log("destroy =>", true);
    };
  }, []);

  // Swap the scene whenever the selected tab changes. Before the game has
  // started this does nothing; the effect above shows the right example then.
  useEffect(() => {
    gameRef.current?.showExample(example);
  }, [example]);

  return <div ref={hostRef} className="pixi-host" />;
}
