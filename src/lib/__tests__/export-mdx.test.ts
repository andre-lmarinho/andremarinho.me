// @vitest-environment node
import { expect, it } from "vitest";
import article from "@/components/content/__tests__/article.mdx?raw";
import carousel from "@/content/components/feature-carousel/demo.html?raw";
import demo from "@/content/projects/turistar/demo.webp";
import turistar from "@/content/projects/turistar/index.mdx?raw";
import { exportMdx } from "../markdown/export-mdx";
import { siteUrl } from "../site";

it("preserves the Turistar case evidence in plain Markdown", async () => {
  const body = turistar.replace(/^---\n[\s\S]*?\n---\n/, "");
  const markdown = await exportMdx({
    body,
    filePath: "src/content/projects/turistar/index.mdx",
  });

  expect(markdown).toContain(new URL(demo.src, siteUrl).href);
  expect(markdown).toContain("15,940 B → 740 B");
  expect(markdown).toContain("129.10 ms → 39.03 ms");
  expect(markdown).toContain("a gap sends them to a snapshot refetch.");
  expect(markdown).not.toMatch(
    /^import |<(?:ArticleBenchmark|ArticleFigure|ResponsiveImage|svg)\b/m,
  );
});

it("preserves benchmark details, comparisons, decisions, and source links", async () => {
  const markdown = await exportMdx({ body: article });
  expect(markdown).toContain(
    "**Measured output:** 6.50 s → 0.99 s (Best of five runs)",
  );
  expect(markdown).toContain("| LCP | 999 ms |");
  expect(markdown).toContain("**Range:** ~1–3 MB → <1 KB");
  expect(markdown).toContain(
    "- **Before:** Sequential.\n- **After:** Concurrent.",
  );
  expect(markdown).toContain(
    "**Cache the promise.**\n\nA `catch` handler clears the cached **promise**.",
  );
  expect(markdown).toContain("[Context](https://example.test/info)");
  expect(markdown).toContain("_Blank lines._");
  expect(markdown).toContain("```html\n<svg>\n\n<rect></rect>\n</svg>\n```");
});

it("resolves an image import from a post using the same exporter", async () => {
  const markdown = await exportMdx({
    body: `import demo from "../projects/turistar/demo.webp";

<ResponsiveImage src={demo} alt="Rome itinerary" sizes="720px" />`,
    filePath: "src/content/posts/example.mdx",
  });

  expect(markdown).toBe(`![Rome itinerary](${new URL(demo.src, siteUrl)})`);
});

it("exports the same standalone HTML used in a component preview", async () => {
  const markdown = await exportMdx({
    body: `import code from "./demo.html?raw";

<ComponentPreview title="Feature Carousel" code={code} />

## Features`,
    filePath: "src/content/components/feature-carousel/index.mdx",
  });

  expect(markdown).toBe(`\`\`\`html\n${carousel}\n\`\`\`\n\n## Features`);
});
