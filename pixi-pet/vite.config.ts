import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  // Relative URLs so the build works from any folder, e.g. GitHub Pages
  base: "./",
  // Compiles JSX and keeps component state when you save (Fast Refresh)
  plugins: [react()],
  resolve: {
    // "@/game/config.ts" means "src/game/config.ts", from any folder.
    // The same alias is in tsconfig.json "paths", so the editor knows it too.
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: {
    port: 8080,
    open: true,
  },
});
