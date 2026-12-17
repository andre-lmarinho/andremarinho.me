// @vitest-environment node
import { expect, it, vi } from "vitest";
import { siteUrl } from "@/lib/site";
import { getStaticPaths as getCardPaths } from "@/pages/[collection]/[slug]/opengraph-image";
import { GET } from "@/pages/sitemap.xml";

const content = vi.hoisted(() => {
  const entry = (
    collection: "posts" | "projects" | "components",
    id: string,
    date?: string,
    data = {},
  ) => ({
    id,
    collection,
    body: "",
    data: {
      title: id,
      description: `About ${id}.`,
      ...(date ? { date } : {}),
      tags: [],
      ...data,
    },
  });
  return {
    posts: [
      entry("posts", "older-post", "2026-01-02"),
      entry("posts", "newer-post", "2026-03-04"),
      entry("posts", "undated-post"),
    ],
    projects: [
      entry("projects", "first-project", "2026-02-03", {
        summary: "A brief card summary.",
        seoDescription: "A longer description.",
      }),
    ],
    components: [entry("components", "first-component", "2026-04-05")],
  };
});

vi.mock("astro:content", () => ({
  getCollection: async (name: string) =>
    name === "posts"
      ? content.posts
      : name === "components"
        ? content.components
        : content.projects,
}));

const pagePaths = Object.keys(import.meta.glob("/src/pages/**/*.astro"))
  .filter((file) => !file.includes("[") && !file.endsWith("/404.astro"))
  .map((file) =>
    file.replace("/src/pages", "").replace(/(\/index)?\.astro$/, ""),
  );
const contentPaths = [
  "/posts/older-post",
  "/posts/newer-post",
  "/posts/undated-post",
  "/projects/first-project",
  "/components/first-component",
];
const publicPaths = [...pagePaths, ...contentPaths].sort();

it("lists every public page", async () => {
  const body = await (await GET()).text();

  expect(pagePaths).toContain("/about");
  expect(body.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
  expect(
    Array.from(body.matchAll(/<loc>(.+?)<\/loc>/g), ([, url]) =>
      url.replace(siteUrl, ""),
    ).sort(),
  ).toEqual(publicPaths);
});

it("creates a social card for every public page", async () => {
  const pageCards = Object.keys(
    import.meta.glob("/src/pages/**/opengraph-image.ts"),
  )
    .filter((file) => !file.includes("["))
    .map((file) =>
      file.replace("/src/pages", "").replace("/opengraph-image.ts", ""),
    );
  const contentCards = (await getCardPaths()).map(
    ({ params }) => `/${params.collection}/${params.slug}`,
  );
  expect([...pageCards, ...contentCards].sort()).toEqual(publicPaths);
});
