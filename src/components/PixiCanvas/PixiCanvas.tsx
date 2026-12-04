import { useEffect, useRef } from "react";

import { startGame } from "@/game/startGame.ts";
import type { GameEvents } from "@/shared/types.ts";

import "./PixiCanvas.css";

/**
 * A React component that owns one PixiJS game. React renders an empty <div>,
 * and the effect below starts Pixi inside it once the <div> is on the page.
 */
export function PixiCanvas({ onBuild }: GameEvents) {
  const hostRef = useRef<HTMLDivElement>(null);

  // Keep the latest callback in a ref, so the game always calls the current
  // one without having to restart when the parent re-renders
  const onBuildRef = useRef(onBuild);
  useEffect(() => {
    onBuildRef.current = onBuild;
  });

  useEffect(() => {
    const host = hostRef.current!;
    let destroy: (() => void) | undefined;
    let unmounted = false;

    startGame(host, { onBuild: (count) => onBuildRef.current(count) }).then(
      (stop) => {
        // React can unmount before Pixi finishes starting (for example when
        // you edit this file and Vite hot-reloads it). If so, stop right away.
        if (unmounted) stop();
        else destroy = stop;
      },
    );

    // The cleanup runs when the component unmounts
    return () => {
      unmounted = true;
      destroy?.();
    };
  }, []);

  return <div ref={hostRef} className="pixi-host" />;
}
