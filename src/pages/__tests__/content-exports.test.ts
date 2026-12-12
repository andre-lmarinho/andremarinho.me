import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { siteName, siteUrl } from "@/lib/site";
import { GET as componentIndexMarkdown } from "@/pages/components/index.md";
import { GET as fullContext } from "@/pages/llms-full.txt";
import {
  GET as postMarkdown,
  getStaticPaths as postParams,
} from "@/pages/posts/[slug]/index.md";
import {
  GET as projectMarkdown,
  getStaticPaths as projectParams,
} from "@/pages/projects/[slug]/index.md";

const content = vi.hoisted(() => {
  const body =
    "## Decision\n\nA [reference](/about).\n\n```ts\nconst value = 1;\n```";
  const entry = (date: string, data: Record<string, string>) => ({
    id: "published",
    body,
    data: {
      title: "Example",
      date,
      tags: [],
      ...data,
    },
  });
  const post = { description: "A note about a technical decision." };
  const component = { description: "An interactive component demo." };
  const project = {
    summary: "A brief card summary.",
    seoDescription: "A longer description of the project's goals and results.",
    alt: "Project cover",
  };
  return {
    body,
    posts: [entry("2026-07-17", post), { ...entry("", post), id: "draft" }],
    projects: [
      entry("2026-07-17", project),
      { ...entry("", project), id: "draft" },
    ],
    components: [entry("2026-07-17", component)],
    descriptions: {
      posts: post.description,
      projects: project.seoDescription,
      components: component.description,
    },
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

beforeEach(() => {
  vi.stubEnv("NODE_ENV", "production");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

it.each([
  ["posts", postMarkdown, postParams],
  ["projects", projectMarkdown, projectParams],
] as const)(
  "serves published %s as discoverable Markdown and excludes drafts",
  async (section, get, params) => {
    expect(await params()).toEqual([{ params: { slug: "published" } }]);
    const context = { params: { slug: "published" } };
    const response = await get(context);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe(
      "text/markdown; charset=utf-8",
    );
    expect(response.headers.get("link")).toContain(
      `<${siteUrl}/${section}/published>; rel="canonical"`,
    );
    expect(response.headers.get("link")).toContain(
      `<${siteUrl}/llms.txt>; rel="describedby"`,
    );
    const text = await response.text();
    expect(
      text.startsWith(`# Example\n\n> ${content.descriptions[section]}\n\n`),
    ).toBe(true);
    expect(text).toContain(`[${siteName}](${siteUrl}/about)`);
    expect(text).toContain("Published: 2026-07-17");
    expect(text).toContain(content.body);
    expect(text).not.toContain("date:");

    for (const slug of ["draft", "missing", "../../llms"]) {
      const result = await get({ params: { slug } });
      expect(result.status, slug).toBe(404);
    }

    vi.stubEnv("NODE_ENV", "development");
    const draft = await (await get({ params: { slug: "draft" } })).text();
    expect(draft).toContain(content.body);
    expect(draft).not.toContain("Published:");
  },
);

it("exports the public overview and complete published bodies without drafts", async () => {
  const response = await fullContext();
  const text = await response.text();

  expect(response.headers.get("content-type")).toBe(
    "text/plain; charset=utf-8",
  );
  expect(text).toContain("remote software engineering roles");
  expect(text).toContain(`By [${siteName}](${siteUrl}/about)`);
  expect(text).toContain("Published: 2026-07-17");
  expect(text).not.toContain("Draft");
  for (const [section, description] of Object.entries(content.descriptions)) {
    const document = text
      .split("\n\n---\n\n")
      .find((part) =>
        part.includes(`\nSource: ${siteUrl}/${section}/published\n`),
      );
    expect(
      document?.startsWith(`# Example\n\n> ${description}\n\n`),
      section,
    ).toBe(true);
  }
  expect(text.split(content.body)).toHaveLength(4);
});

it("serves the component gallery as Markdown", async () => {
  const response = await componentIndexMarkdown();
  const text = await response.text();

  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe(
    "text/markdown; charset=utf-8",
  );
  expect(response.headers.get("link")).toContain(
    `<${siteUrl}/components>; rel="canonical"`,
  );
  expect(text.startsWith("# Components\n\n> ")).toBe(true);
  expect(text).toContain(`[${siteName}](${siteUrl}/about)`);
  expect(text).toContain(
    `[Example](${siteUrl}/components/published/index.md): ${content.descriptions.components}`,
  );
});
