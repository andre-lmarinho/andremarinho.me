// @vitest-environment node
import mdxRenderer from "@astrojs/mdx/server.js";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { JSDOM } from "jsdom";
import { expect, it } from "vitest";
import Article from "./article.mdx";

const container = await AstroContainer.create();
container.addServerRenderer({ name: "astro:jsx", renderer: mdxRenderer });
const document = new JSDOM(await container.renderToString(Article)).window
  .document;

it("preserves Markdown syntax and link behavior when rendering MDX", () => {
  expect(document.querySelector("h2")?.id).toBe("context");
  expect(document.querySelector("p")?.textContent).toBe(
    '"Quotes" -- no substitutions...',
  );
  const external = document.querySelector('a[title="Evidence"]');
  expect(external?.querySelector("strong")?.textContent).toBe("External");
  expect(external?.getAttribute("target")).toBe("_blank");
  expect(external?.getAttribute("rel")).toBe("noopener noreferrer");
  expect(
    document.querySelector('a[href="/about"]')?.hasAttribute("target"),
  ).toBe(false);
  const code = document.querySelector("pre code");
  expect(code?.textContent?.trimEnd()).toBe("<svg>\n\n<rect></rect>\n</svg>");
  expect(code?.querySelector("span[style*='color:']")).not.toBeNull();
  expect(code?.closest("pre")?.getAttribute("tabindex")).toBe("0");
});

it("renders static article components and their Markdown children", () => {
  const asides = Array.from(document.querySelectorAll("aside"));
  const measured = asides.find(
    (aside) => aside.firstElementChild?.textContent === "Measured output",
  );
  const range = asides.find(
    (aside) => aside.firstElementChild?.textContent === "Range",
  );

  expect(measured?.querySelectorAll('[aria-hidden="true"]')).toHaveLength(2);
  expect(range?.querySelectorAll('[aria-hidden="true"]')).toHaveLength(0);
  expect(document.querySelector("tbody td")?.textContent).toBe("LCP");
  expect(document.body.textContent).toContain("Sequential.");
  const decision = asides.find(
    (aside) => aside.firstElementChild?.textContent === "Engineering decision",
  );
  expect(decision?.querySelector("strong")?.textContent).toBe("promise");
  expect(document.querySelector("figure")?.getAttribute("data-width")).toBe(
    "full",
  );
  expect(
    document.querySelector("figure section")?.getAttribute("tabindex"),
  ).toBe("0");
  expect(
    document.querySelectorAll("figure svg rect, figure svg circle"),
  ).toHaveLength(2);
  expect(
    document
      .querySelector('a[href="https://example.test/info"]')
      ?.getAttribute("rel"),
  ).toBe("noopener noreferrer");
  expect(document.querySelector("astro-island")).toBeNull();
});
