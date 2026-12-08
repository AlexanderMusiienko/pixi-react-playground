import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "@/app/App.tsx";

import "@/styles/global.css";

// React takes over the #app element from index.html.
//
// <StrictMode> only does something in development. It mounts every component,
// unmounts it and mounts it again, to catch effects that don't clean up after
// themselves. For PixiCanvas that means a Pixi app is started, destroyed and
// started again on page load, so its cleanup has to be right: see
// PixiCanvas.tsx, and the tween and DevTools fixes in startGame.ts.
createRoot(document.getElementById("app")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
