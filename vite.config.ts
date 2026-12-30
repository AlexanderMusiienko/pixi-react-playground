import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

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
  // Vitest reads this same file, so tests get the React plugin and the @/
  // alias for free. Two kinds of tests, each a "project":
  test: {
    // `npm run coverage`: which lines the tests ran. v8 coverage is
    // collected by the JavaScript engine itself, in Node and in Chromium,
    // so both projects add to one report.
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.ts", "src/**/*.d.ts", "src/test/**"],
      reportsDirectory: "coverage",
      // text: a table in the terminal; html: browsable source with every
      // line marked; json-summary: the numbers the chart page is made from
      reporter: ["text", "html", "json-summary"],
    },
    projects: [
      {
        // Unit tests: plain functions, run in Node. Fast, no browser.
        extends: true,
        test: {
          name: "unit",
          include: ["src/**/*.test.ts"],
          exclude: ["src/**/*.browser.test.ts"],
          environment: "node",
        },
      },
      {
        // Integration tests: real Pixi in a real Chromium (WebGL, canvas,
        // fonts, pointer events), with no window on screen
        extends: true,
        test: {
          name: "browser",
          include: ["src/**/*.browser.test.ts"],
          browser: {
            enabled: true,
            headless: true,
            // Lets Chromium fall back to software WebGL on a machine with
            // no GPU, such as a CI server
            provider: playwright({
              launchOptions: { args: ["--enable-unsafe-swiftshader"] },
            }),
            instances: [{ browser: "chromium" }],
            // The page the tests run in. Big enough for a 1280 x 720
            // canvas, so layouts see the whole canvas as on screen.
            viewport: { width: 1280, height: 800 },
          },
        },
      },
    ],
  },
});
