import { createRoot } from "react-dom/client";

import { App } from "@/app/App.tsx";
import "@/styles/global.css";

// React takes over the #app element from index.html.
//
// No <StrictMode> here on purpose: in development it mounts every component
// twice, which starts and destroys a whole Pixi app within milliseconds.
// @pixi/ui keeps button animations in one shared list, and a button destroyed
// mid-animation leaves a broken entry there that throws on every update.
createRoot(document.getElementById("app")!).render(<App />);
