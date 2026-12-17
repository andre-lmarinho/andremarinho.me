// @vitest-environment node
import { expect, it, vi } from "vitest";
import { siteUrl } from "@/lib/site";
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

it("lists every route and dates the entries that have content dates", async () => {
  const response = await GET();
  const body = await response.text();

  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe(
    "application/xml; charset=utf-8",
  );
  expect(body.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
  expect(body).toContain(
    `<url><loc>${siteUrl}/components/first-component</loc><lastmod>2026-04-05</lastmod></url>`,
  );
  expect(body).toContain(
    `<url><loc>${siteUrl}/posts/newer-post</loc><lastmod>2026-03-04</lastmod></url>`,
  );
  expect(body).toContain(
    `<url><loc>${siteUrl}/components</loc><lastmod>2026-04-05</lastmod></url>`,
  );
  expect(body).toContain(
    `<url><loc>${siteUrl}/posts</loc><lastmod>2026-03-04</lastmod></url>`,
  );
  expect(body).toContain(`<url><loc>${siteUrl}</loc></url>`);
  expect(body).toContain(`<url><loc>${siteUrl}/about</loc></url>`);
  expect(body).toContain(`<url><loc>${siteUrl}/posts/undated-post</loc></url>`);
  expect(body.match(/<url>/g)).toHaveLength(10);
});
