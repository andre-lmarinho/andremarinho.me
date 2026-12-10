// @vitest-environment node

import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import Markdown from "../Markdown.astro";

const container = await AstroContainer.create();

async function render(content: string) {
  const html = await container.renderToString(Markdown, {
    props: { content },
  });
  return new JSDOM(html).window.document;
}

describe("Markdown", () => {
  it("renders native anchors and opens external destinations in another tab", async () => {
    const links = [
      ["Source", "https://github.com/example/repo?a=1&b=2", true],
      ["HTTP", "http://example.com", true],
      ["Protocol relative", "//example.com", true],
      ["Project", "/projects/turistar", false],
      ["Same origin", "https://andremarinho.me/about", false],
      ["Anchor", "#context", false],
    ] as const;
    const page = await render(
      links
        .map(([label, href]) => `[**${label}**](${href} "Evidence")`)
        .join("\n\n"),
    );

    for (const [label, href, external] of links) {
      const link = [...page.querySelectorAll("a")].find(
        (candidate) => candidate.textContent === label,
      );
      expect(link?.getAttribute("href")).toBe(href);
      expect(link?.querySelector("strong")).not.toBeNull();
      expect(link?.getAttribute("title")).toBe("Evidence");
      expect(link?.getAttribute("target")).toBe(external ? "_blank" : null);
      expect(link?.getAttribute("rel")).toBe(
        external ? "noopener noreferrer" : null,
      );
    }
  });

  it("preserves prose, punctuation, lists, tables, and unhighlighted code", async () => {
    const page = await render(
      '## Context\n\n"Quotes" -- no substitutions...\n\n- One item\n\n| Name | Value |\n| --- | --- |\n| Example | 1 |\n\n```html\n<a href="/about">Example</a>\n```',
    );
    expect(page.querySelector(".prose h2")?.textContent).toBe("Context");
    expect(page.querySelector(".prose h2")?.id).toBe("context");
    expect(page.querySelector(".prose p")?.textContent).toBe(
      '"Quotes" -- no substitutions...',
    );
    expect(page.querySelector("li")?.textContent).toBe("One item");
    expect(page.querySelector("table")).not.toBeNull();
    expect(page.querySelector("pre code")?.textContent).toBe(
      '<a href="/about">Example</a>',
    );
    expect(page.querySelector("pre code span[style*='color:']")).not.toBeNull();
    expect(page.querySelector("pre")?.getAttribute("tabindex")).toBe("0");
  });

  it("renders article elements from container directives", async () => {
    const page = await render(`
:::benchmark{label="Benchmark / Example" before-label="Previous" before="4" after-label="Memoized" after="1" note="Isolated run"}
:::

:::comparison{label="Cache granularity" left-title="Value" left="Sequential only." right-title="Promise" right="Concurrent too."}
:::

:::decision{title="Cache the promise."}
A \`catch\` handler clears the cached **promise**.
:::

:::figure{label="FIG. 01" meta="EXAMPLE / FLOW" caption="One lookup." width="full"}
<svg viewBox="0 0 10 10"><rect width="10" height="10"></rect></svg>
:::

:::figure{label="FIG. 02" caption="Default width."}
<svg viewBox="0 0 10 10"><rect width="10" height="10"></rect></svg>
:::

:::source{title="tRPC — Context" href="https://trpc.io/docs/server/context" meta="trpc.io · docs"}
:::
`);

    expect(
      page.querySelector(".article-benchmark .article-eyebrow")?.textContent,
    ).toBe("Benchmark / Example");
    expect(
      page.querySelectorAll(".article-benchmark-value")[0]?.textContent,
    ).toBe("4");
    expect(page.querySelectorAll(".article-bar > span")).toHaveLength(2);
    expect(page.querySelector(".article-comparison")?.textContent).toContain(
      "Sequential only.",
    );
    expect(
      page.querySelector(".article-decision-body strong")?.textContent,
    ).toBe("promise");
    expect(page.querySelector(".article-decision-body code")?.textContent).toBe(
      "catch",
    );
    expect(page.querySelector("figure.article-figure svg")).not.toBeNull();
    expect(page.querySelector("figcaption")?.textContent).toContain(
      "One lookup.",
    );
    expect(
      page.querySelector("figure.article-figure")?.getAttribute("data-width"),
    ).toBe("full");
    expect(
      page
        .querySelectorAll("figure.article-figure")[1]
        ?.hasAttribute("data-width"),
    ).toBe(false);

    const source = page.querySelector(".article-source");
    expect(source?.getAttribute("href")).toBe(
      "https://trpc.io/docs/server/context",
    );
    expect(source?.getAttribute("target")).toBe("_blank");
    expect(source?.getAttribute("rel")).toBe("noopener noreferrer");
    expect(page.body.textContent).not.toContain(":::");
  });

  it("renders a benchmark table inside the card", async () => {
    const page = await render(`
:::benchmark{label="Benchmark / Tool" before="6.50 s" after="0.99 s" note="Best of five runs"}
| Check | Before | After |
| ----- | -----: | ----: |
| Lint  | 2.21 s | 0.19 s |

:::
`);

    const detail = page.querySelector(
      ".article-benchmark .article-benchmark-detail",
    );
    expect(detail?.querySelectorAll("tbody tr")).toHaveLength(1);
    expect(detail?.querySelector("td")?.textContent).toBe("Lint");
    expect(
      page.querySelector(".article-benchmark .article-note")?.textContent,
    ).toBe("Best of five runs");
    expect(page.querySelector(".article-benchmark-value")?.textContent).toBe(
      "6.50 s",
    );
  });

  it("draws bars only when both benchmark values are single numbers", async () => {
    const page = await render(`
:::benchmark{label="Range" before="~1–3 MB" after="<1 KB"}
:::

:::benchmark{label="Threshold" before="73/100" after="≥90/100"}
:::

:::benchmark{label="One range" before="~30–60" after="1"}
:::

:::benchmark{label="Exact" before="6.50 s" after="0.99 s"}
:::
`);

    const cards = [...page.querySelectorAll(".article-benchmark")];
    expect(cards[0]?.querySelectorAll(".article-bar")).toHaveLength(0);
    expect(cards[1]?.querySelectorAll(".article-bar")).toHaveLength(0);
    expect(cards[2]?.querySelectorAll(".article-bar")).toHaveLength(0);
    expect(cards[3]?.querySelectorAll(".article-bar")).toHaveLength(2);
  });

  it("renders a benchmark card without a summary comparison", async () => {
    const page = await render(`
:::benchmark{label="Measured output"}
| Metric | Result |
| ------ | -----: |
| LCP    | 999 ms |

:::
`);

    expect(page.querySelector(".article-benchmark-grid")).toBeNull();
    expect(page.querySelectorAll(".article-bar")).toHaveLength(0);
    expect(
      page.querySelector(".article-benchmark-detail tbody td")?.textContent,
    ).toBe("LCP");
  });

  it("renders an SVG figure that contains blank lines", async () => {
    const page = await render(`
:::figure{label="FIG. 01" caption="Blank lines."}
<svg viewBox="0 0 10 10" role="img">
  <title>Blank lines</title>

  <rect width="10" height="10"></rect>
    
  <circle cx="5" cy="5" r="2"></circle>
</svg>
:::
`);

    const svg = page.querySelector("figure.article-figure svg");
    expect(svg?.querySelectorAll("rect, circle")).toHaveLength(2);
    expect(page.querySelector("figure.article-figure pre")).toBeNull();
  });

  it("keeps blank lines in code blocks that show SVG", async () => {
    const page = await render("```html\n<svg>\n\n<rect></rect>\n</svg>\n```");

    expect(page.querySelector("pre code")?.textContent).toBe(
      "<svg>\n\n<rect></rect>\n</svg>",
    );
  });

  it("keeps the content of unknown directives", async () => {
    const page = await render(":::unknown\nVisible **content**.\n:::");

    expect(page.querySelector(".prose")?.textContent).toContain(
      "Visible content.",
    );
    expect(page.querySelector(".prose strong")?.textContent).toBe("content");
  });
});
