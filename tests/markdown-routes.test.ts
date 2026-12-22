import { expect, it, vi } from "vitest";
import { siteUrl } from "@/lib/site";
import {
  getStaticPaths,
  GET as markdown,
} from "@/pages/[collection]/[slug]/index.md";
import { GET as fullContext } from "@/pages/llms-full.txt";

async function getMarkdown(collection: string, slug: string) {
  const path = (await getStaticPaths()).find(
    ({ params }) => params.collection === collection && params.slug === slug,
  );
  if (!path) throw new Error(`No route for ${collection}/${slug}`);
  return markdown(path);
}

const content = vi.hoisted(() => {
  const body =
    "## Decision\n\nA [reference](/about).\n\n```ts\nconst value = 1;\n```";
  const entry = (
    collection: "posts" | "projects" | "components",
    date: string | undefined,
    data: Record<string, string>,
  ) => ({
    id: "published",
    collection,
    body,
    data: {
      title: "Example",
      ...(date ? { date } : {}),
      tags: [],
      ...data,
    },
  });
  const post = { description: "A note about a technical decision." };
  const component = { description: "An interactive component demo." };
  const project = {
    summary: "A brief card summary.",
    seoDescription: "A longer description of the project's goals and results.",
  };
  const link = "https://example.com/";
  return {
    body,
    link,
    posts: [
      entry("posts", "2026-07-17", post),
      { ...entry("posts", undefined, post), id: "undated" },
    ],
    projects: [
      entry("projects", "2026-07-17", { ...project, link }),
      { ...entry("projects", undefined, project), id: "undated" },
    ],
    components: [entry("components", "2026-07-17", component)],
    descriptions: {
      posts: post.description,
      projects: project.seoDescription,
      components: component.description,
    },
  };
});

vi.mock("astro:content", () => ({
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

it("creates one Markdown route for each entry", async () => {
  const paths = (await getStaticPaths()).map(
    ({ params }) => `${params.collection}/${params.slug}`,
  );
  expect(paths.sort()).toEqual([
    "components/published",
    "posts/published",
    "posts/undated",
    "projects/published",
    "projects/undated",
  ]);
});

it.each(["posts", "projects"] as const)(
  "publishes the %s body with its date when there is one",
  async (section) => {
    const text = await (await getMarkdown(section, "published")).text();
    expect(
      text.startsWith(`# Example\n\n> ${content.descriptions[section]}\n\n`),
    ).toBe(true);
    expect(text).toContain("Published: 2026-07-17");
    expect(text).toContain(content.body);

    const undated = await (await getMarkdown(section, "undated")).text();
    expect(undated).toContain(content.body);
    expect(undated).not.toContain("Published:");
  },
);

it("links a project to its public address when it has one", async () => {
  const projectLink = `Project link: <${content.link}>`;
  const text = await (await getMarkdown("projects", "published")).text();
  expect(text).toContain(projectLink);
  expect(await (await fullContext()).text()).toContain(projectLink);

  const unlinked = await (await getMarkdown("projects", "undated")).text();
  expect(unlinked).not.toContain("Project link:");
});

it("publishes components without a publication date", async () => {
  const text = await (await getMarkdown("components", "published")).text();
  expect(text).toContain(content.body);
  expect(text).not.toContain("Published:");
});

it("keeps every document and its source URL in llms-full.txt", async () => {
  const text = await (await fullContext()).text();

  for (const path of [
    "posts/published",
    "posts/undated",
    "projects/published",
    "projects/undated",
    "components/published",
  ]) {
    const document = text
      .split("\n\n---\n\n")
      .find((part) => part.includes(`\nSource: ${siteUrl}/${path}\n`));
    expect(document, path).toContain(content.body);
  }
});
