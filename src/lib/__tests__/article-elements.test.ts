import { describe, expect, it } from "vitest";
import { exportMarkdown } from "@/lib/markdown/article-elements";

const source = `Intro.

:::benchmark{label="Benchmark / Example" before="~4–6" before-label="Before" after="1" after-label="After" note="Isolated"}
:::

:::source{title="tRPC — Context" href="https://trpc.io/docs/server/context"}
:::

:::decision{title="Cache the promise."}
A \`catch\` handler clears it.
:::

:::comparison{left-title="Value" left="Sequential." right-title="Promise" right="Concurrent."}
:::

:::figure{label="FIG. 01" caption="One lookup."}
<svg viewBox="0 0 10 10"><rect width="10" height="10"></rect></svg>
:::
`;

describe("exportMarkdown", () => {
  it("rewrites article directives as plain Markdown", () => {
    const output = exportMarkdown(source);

    expect(output).toContain("**Benchmark / Example:** ~4–6 → 1 (Isolated)");
    expect(output).toContain(
      "[tRPC — Context](https://trpc.io/docs/server/context)",
    );
    expect(output).toContain("**Cache the promise.**");
    expect(output).toContain("A `catch` handler clears it.");
    expect(output).toContain("- **Value:** Sequential.");
    expect(output).toContain("- **Promise:** Concurrent.");
    expect(output).toContain("_One lookup._");
    expect(output).not.toContain(":::");
    expect(output).not.toContain("<svg");
  });

  it("keeps the body of an unknown directive", () => {
    expect(exportMarkdown(":::unknown\nVisible **content**.\n:::")).toBe(
      "Visible **content**.",
    );
  });

  it("surfaces descriptive benchmark labels", () => {
    const output = exportMarkdown(
      ':::benchmark{label="Speed" before="4" before-label="queries" after="1" after-label="queries"}\n:::',
    );

    expect(output).toBe("**Speed:** 4 → 1 (queries)");
  });

  it("keeps a benchmark table in the Markdown export", () => {
    const output = exportMarkdown(
      ':::benchmark{label="Benchmark / Tool" before="6.50 s" after="0.99 s" note="Five runs"}\n| Check | Before | After |\n| --- | --- | --- |\n| Lint | 2.21 s | 0.19 s |\n\n:::',
    );

    expect(output).toContain(
      "**Benchmark / Tool:** 6.50 s → 0.99 s (Five runs)",
    );
    expect(output).toContain("| Lint | 2.21 s | 0.19 s |");
  });

  it("exports a benchmark card without a summary", () => {
    const output = exportMarkdown(
      ':::benchmark{label="Measured output"}\n| Metric | Result |\n| --- | --- |\n| LCP | 999 ms |\n\n:::',
    );

    expect(output).toBe(
      "**Measured output:**\n\n| Metric | Result |\n| --- | --- |\n| LCP | 999 ms |",
    );
  });
});
