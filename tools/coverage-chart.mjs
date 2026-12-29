// Turns Vitest's coverage numbers into one page of charts.
//
//   npm run coverage   (runs the tests with coverage, then this script)
//
// Reads  coverage/coverage-summary.json  (written by Vitest's json-summary
// reporter) and writes  coverage/chart.html,  a self-contained page: totals,
// a bar per file grouped by folder, and the trend across runs. Each run's
// totals are also added to  .coverage-history.json,  so the trend grows
// every time you run it (the coverage folder itself is wiped by each run).

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { relative, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const summaryPath = resolve(root, "coverage/coverage-summary.json");
const historyPath = resolve(root, ".coverage-history.json");
const outputPath = resolve(root, "coverage/chart.html");

const METRICS = ["lines", "statements", "functions", "branches"];
// How many runs the trend chart keeps
const HISTORY_LIMIT = 50;

if (!existsSync(summaryPath)) {
  console.error(`No ${relative(root, summaryPath)}. Run "npm run coverage".`);
  process.exit(1);
}

const summary = JSON.parse(readFileSync(summaryPath, "utf8"));
const pick = (entry) =>
  Object.fromEntries(
    METRICS.map((metric) => [
      metric,
      { covered: entry[metric].covered, total: entry[metric].total },
    ]),
  );

const totals = pick(summary.total);

// Files with nothing to run (type-only files) have no coverage to show
const files = Object.entries(summary)
  .filter(([path]) => path !== "total")
  .map(([path, entry]) => {
    const name = relative(root, path).replaceAll("\\", "/");
    const slash = name.lastIndexOf("/");
    return {
      path: name,
      folder: name.slice(0, slash),
      file: name.slice(slash + 1),
      ...pick(entry),
    };
  })
  .filter((file) => file.statements.total > 0)
  // By folder first, so each folder's files sit together under one heading
  .toSorted(
    (a, b) => a.folder.localeCompare(b.folder) || a.file.localeCompare(b.file),
  );

const history = existsSync(historyPath)
  ? JSON.parse(readFileSync(historyPath, "utf8"))
  : [];
history.push({ date: new Date().toISOString(), ...totals });
const kept = history.slice(-HISTORY_LIMIT);
writeFileSync(historyPath, JSON.stringify(kept, null, 2) + "\n");

// Embedded as JSON inside a <script>. Escaping "<" stops a file name like
// "</script>" from ending the script early.
const data = JSON.stringify({ totals, files, history: kept }).replaceAll(
  "<",
  "\\u003c",
);

const template = readFileSync(
  resolve(import.meta.dirname, "coverage-chart.html"),
  "utf8",
);
writeFileSync(outputPath, template.replace("__COVERAGE_DATA__", data));

console.log(`Coverage charts: ${outputPath}`);
