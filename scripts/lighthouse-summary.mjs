import { readdirSync, readFileSync } from "node:fs";

const dir = ".lighthouseci";
const width = 28;
const groups = new Map();

const categories = [
  ["Perf", "performance", Math.max],
  ["A11y", "accessibility", Math.min],
  ["BP", "best-practices", Math.min],
  ["SEO", "seo", Math.min],
];

for (const file of readdirSync(dir).sort()) {
  if (!/^lhr-.*\.json$/.test(file)) continue;

  const report = JSON.parse(readFileSync(`${dir}/${file}`, "utf8"));
  const route = new URL(report.finalUrl).pathname;
  const runs = groups.get(route) ?? [];

  runs.push(report);
  groups.set(route, runs);
}

if (!groups.size) {
  throw new Error("No Lighthouse reports found");
}

function printRow(route, scores) {
  const label =
    route.length > width ? `${route.slice(0, width - 3)}...` : route;

  console.log(
    [label.padEnd(width), ...scores.map((score) => String(score).padStart(4))]
      .join("  "),
  );
}

console.log("\nLighthouse — Mobile\n");

printRow("Route", categories.map(([label]) => label));
console.log("─".repeat(width + 24));

for (const [route, runs] of groups) {
  const scores = categories.map(([, category, aggregate]) =>
    Math.round(
      aggregate(...runs.map((run) => run.categories[category].score)) * 100,
    ),
  );

  printRow(route, scores);
}

console.log();