// @vitest-environment node
import { expect, it, vi } from "vitest";
import { siteUrl } from "@/lib/site";
import { GET } from "@/pages/llms.txt";

const content = vi.hoisted(() => {
  const entry = (
    collection: "posts" | "projects" | "components",
    id: string,
    date?: string,
  ) => ({
    id,
    collection,
    body: "The content.",
    data: {
      title: id,
      description: `About ${id}.`,
      seoDescription: `About the ${id} project.`,
      ...(date ? { date } : {}),
      tags: [],
    },
  });
  return {
    posts: [
      entry("posts", "first-post", "2026-07-17"),
      entry("posts", "undated"),
    ],
    projects: [
      entry("projects", "first-project", "2026-07-17"),
      entry("projects", "undated"),
    ],
    components: [entry("components", "first-component", "2026-07-17")],
  };
});

vi.mock("astro:content", () => ({
  getEntry: async (name: string, id: string) => {
    const entries =
      name === "posts"
        ? content.posts
        : name === "components"
          ? content.components
          : content.projects;
    return entries.find((entry) => entry.id === id);
  },
  getCollection: async (
    name: string,
    filter?: (entry: { id: string }) => boolean,
  ) => {
    const entries =
      name === "posts"
        ? content.posts
        : name === "components"
          ? content.components
          : content.projects;
    return filter ? entries.filter(filter) : entries;
  },
}));

it("links every entry to its Markdown in the llms.txt format", async () => {
  const body = await (await GET()).text();

  expect(body).toMatch(/^# .+\n\n> .+\n/);
  for (const path of [
    "projects/first-project",
    "projects/undated",
    "posts/first-post",
    "posts/undated",
    "components/first-component",
  ]) {
    expect(body).toContain(`](${siteUrl}/${path}/index.md): `);
  }

  for (const section of body.split(/^## .+$/m).slice(1)) {
    for (const line of section.trim().split("\n")) {
      expect(line).toMatch(/^- \[.+\]\((https:\/\/|mailto:).+\): .+/);
    }
  }
});
