// @vitest-environment node
import { expect, it, vi } from "vitest";
import { email, siteName, siteUrl } from "@/lib/site";
import { GET as homeMarkdown } from "@/pages/index.md";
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

it("serves a professional overview and links to published Markdown", async () => {
  const response = await GET();
  const body = await response.text();

  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe(
    "text/plain; charset=utf-8",
  );
  expect(body).toMatch(new RegExp(`^# ${siteName}\\n\\n> .+\\n`));
  expect(body).not.toContain("/resume.pdf");
  expect(body).toContain(`[Email](mailto:${email})`);
  expect(body).toContain(`${siteUrl}/llms-full.txt`);

  for (const [section, slug] of [
    ["projects", "first-project"],
    ["posts", "first-post"],
    ["components", "first-component"],
  ] as const) {
    expect(body).toContain(`[${slug}](${siteUrl}/${section}/${slug}/index.md)`);
  }
  expect(body).toContain("/posts/undated/index.md");
  expect(body).toContain("/projects/undated/index.md");

  // Every H2 section is a link list, as required by the llms.txt format.
  for (const section of body.split(/^## .+$/m).slice(1)) {
    for (const line of section.trim().split("\n")) {
      expect(line).toMatch(/^- \[.+\]\((https:\/\/|mailto:).+\): .+/);
    }
  }
});

it("serves the home page as Markdown with the same content", async () => {
  const response = await homeMarkdown();

  expect(response.headers.get("content-type")).toBe(
    "text/markdown; charset=utf-8",
  );
  expect(response.headers.get("link")).toContain(
    `<${siteUrl}/>; rel="canonical"`,
  );
  expect(await response.text()).toBe(await (await GET()).text());
});
