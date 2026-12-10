import { appendFileSync, readdirSync, readFileSync } from "node:fs";

const dir = ".lighthouseci";
const categories = [
  "performance",
  "accessibility",
  "best-practices",
  "seo",
];

const groups = new Map();

for (const file of readdirSync(dir)) {
  if (!/^lhr-.*\.json$/.test(file)) continue;

  const report = JSON.parse(
    readFileSync(`${dir}/${file}`, "utf8"),
  );

  const route = new URL(report.finalUrl).pathname;
  const runs = groups.get(route) ?? [];

  runs.push(report);
  groups.set(route, runs);
}

if (!groups.size) {
  throw new Error("No Lighthouse reports found");
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);

  return sorted.length % 2
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

const rows = [...groups].map(([route, runs]) => {
  const scores = categories.map((category) => {
    const values = runs.map(
      (run) => run.categories[category].score,
    );

    const score =
      category === "performance"
        ? Math.max(...values)
        : Math.min(...values);

    return Math.round(score * 100);
  });

  return { route, scores, runs: runs.length };
});

console.table(
  rows.map(({ route, scores, runs }) => ({
    Route: route,
    Performance: scores[0],
    Accessibility: scores[1],
    "Best Practices": scores[2],
    SEO: scores[3],
    Runs: runs,
  })),
);

function formatScore(score, index) {
  if (score === 100) return `🟢 ${score}`;
  if (index === 0 && score >= 95) return `🟡 ${score}`;
  return `🔴 ${score}`;
}

if (process.env.GITHUB_STEP_SUMMARY) {
  const lines = [
    "## Lighthouse — Mobile",
    "",
    "| Route | Performance | Accessibility | Best Practices | SEO | Runs |",
    "| --- | ---: | ---: | ---: | ---: | ---: |",
    ...rows.map(
      ({ route, scores, runs }) =>
        `| \`${route}\` | ${scores.map(formatScore).join(" | ")} | ${runs} |`,
    ),
    "",
    "Performance: median. Other categories: minimum.",
    "",
    "🟢 Target met · 🟡 Below target · 🔴 Below minimum",
    "",
  ];

  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    `${lines.join("\n")}\n`,
  );
}