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
});
