// @vitest-environment node

import { experimental_AstroContainer as AstroContainer } from "astro/container";
import type { ComponentProps } from "astro/types";
import { JSDOM } from "jsdom";
import { expect, it } from "vitest";
import PageHead from "@/components/seo/PageHead.astro";
import { siteUrl } from "@/lib/site";

async function renderHead(
  path: string,
  props: ComponentProps<typeof PageHead>,
) {
  const container = await AstroContainer.create();
  const html = await container.renderToString(PageHead, {
    props,
    request: new Request(`${siteUrl}${path}`),
  });
  const { document } = new JSDOM(html).window;
  return {
    title: document.title,
    meta: (name: string) =>
      Array.from(
        document.querySelectorAll(
          `meta[name="${name}"], meta[property="${name}"]`,
        ),
        (element) => element.getAttribute("content"),
      ),
    link: (selector: string) =>
      document.querySelector(`link${selector}`)?.getAttribute("href"),
  };
}

const canonical = '[rel="canonical"]';
const markdown = '[type="text/markdown"]';

it.each(["/posts/example", "/posts/example/"])(
  "derives every article URL from %s",
  async (path) => {
    const url = `${siteUrl}/posts/example`;
    const head = await renderHead(path, {
      title: "Example",
      description: "A technical decision.",
      article: { date: "2026-07-17", tags: ["astro", "testing"] },
    });

    expect(head.title).toBe("Example - André Marinho");
    expect(head.link(canonical)).toBe(url);
    expect(head.link(markdown)).toBe(`${url}/index.md`);
    expect(head.link('[rel="author"]')).toBe(`${siteUrl}/about`);
    expect(head.meta("og:url")).toEqual([url]);
    expect(head.meta("og:title")).toEqual(["Example"]);
    expect(head.meta("og:type")).toEqual(["article"]);
    expect(head.meta("og:image")).toEqual([`${url}/opengraph-image`]);
    expect(head.meta("twitter:image")).toEqual([`${url}/opengraph-image`]);
    expect(head.meta("article:published_time")).toEqual(["2026-07-17"]);
    expect(head.meta("article:tag")).toEqual(["astro", "testing"]);
  },
);

it("omits an unavailable publication date", async () => {
  const head = await renderHead("/posts/example", {
    title: "Example",
    description: "A technical decision.",
    article: { tags: [] },
  });
  expect(head.meta("og:type")).toEqual(["article"]);
  expect(head.meta("article:published_time")).toEqual([]);
});

it("describes the home page with the site name and its Markdown index", async () => {
  const head = await renderHead("/", { description: "A short introduction." });
  expect(head.title).toBe("André Marinho - Software Engineer");
  expect(head.link(canonical)).toBe(`${siteUrl}/`);
  expect(head.link(markdown)).toBe(`${siteUrl}/index.md`);
  expect(head.meta("og:image")).toEqual([`${siteUrl}/opengraph-image`]);
  expect(head.meta("og:site_name")).toEqual(["André Marinho"]);
});

it("describes section pages without article metadata", async () => {
  const head = await renderHead("/about", {
    title: "About",
    description: "About the author.",
    type: "profile",
  });
  expect(head.meta("og:type")).toEqual(["profile"]);
  expect(head.meta("og:title")).toEqual(["About - André Marinho"]);
  expect(head.link(markdown)).toBe(`${siteUrl}/about/index.md`);
  expect(head.meta("article:author")).toEqual([]);
});

it("keeps unindexed pages out of search and uses the home card", async () => {
  const head = await renderHead("/404", {
    title: "Page not found",
    description: "Missing.",
    noindex: true,
  });
  expect(head.meta("robots")).toEqual(["noindex"]);
  expect(head.link(canonical)).toBeUndefined();
  expect(head.link(markdown)).toBeUndefined();
  expect(head.meta("og:image")).toEqual([`${siteUrl}/opengraph-image`]);
  expect(head.meta("og:image:alt")).toEqual([
    "André Marinho - Software Engineer",
  ]);
});
