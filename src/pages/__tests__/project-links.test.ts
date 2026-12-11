// @vitest-environment node
import mdxRenderer from "@astrojs/mdx/server.js";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { JSDOM } from "jsdom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Article from "@/components/content/__tests__/article.mdx";
import Turistar from "@/content/projects/turistar/index.mdx";
import { getPost, getPosts } from "@/lib/posts";
import PostPage from "@/pages/posts/[slug]/index.astro";
import ProjectPage from "@/pages/projects/[slug]/index.astro";

// Vitest loads server factories; Astro check types page imports as components.
type ContainerComponent = Parameters<AstroContainer["renderToString"]>[0];
const postPage = PostPage as unknown as ContainerComponent;
const projectPage = ProjectPage as unknown as ContainerComponent;

const content = vi.hoisted(() => {
  const entry = (id: string, data: Record<string, unknown>) => ({
    id,
    body: "The content.",
    data: {
      title: id,
      description: `About ${id}.`,
      summary: `About ${id}.`,
      seoDescription: `About the ${id} project.`,
      tags: [],
      alt: "Project cover",
      ...data,
    },
  });
  const published = "2026-07-17";
  return {
    posts: [
      entry("related", { date: published, project: "turistar" }),
      entry("general", { date: published }),
      entry("missing", { date: published, project: "missing" }),
      entry("draft-project", { date: published, project: "draft" }),
      entry("draft", { project: "turistar" }),
      entry("other", { date: published, project: "other" }),
    ],
    projects: [
      entry("turistar", { date: published }),
      entry("other", { date: published }),
      entry("skills", { date: published }),
      entry("draft", {}),
    ],
  };
});

vi.mock("astro:content", () => ({
  render: async (entry: { id: string }) => ({
    Content: entry.id === "turistar" ? Turistar : Article,
  }),
  getEntry: async (name: string, id: string) => {
    const entries = name === "posts" ? content.posts : content.projects;
    return entries.find((entry) => entry.id === id);
  },
  getCollection: async (
    name: string,
    filter?: (entry: { id: string }) => boolean,
  ) => {
    const entries = name === "posts" ? content.posts : content.projects;
    return filter ? entries.filter(filter) : entries;
  },
}));

async function createContainer() {
  const container = await AstroContainer.create();
  container.addServerRenderer({ name: "astro:jsx", renderer: mdxRenderer });
  return container;
}

describe("project links", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "production");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("reads the optional project field without requiring it on general posts", async () => {
    expect((await getPost("related"))?.project).toBe("turistar");
    expect((await getPost("general"))?.project).toBeUndefined();
    expect((await getPosts()).some((post) => post.slug === "draft")).toBe(
      false,
    );
  });

  it("links an article to its published project", async () => {
    const container = await createContainer();
    const html = await container.renderToString(postPage, {
      params: { slug: "related" },
    });
    const page = new JSDOM(html).window.document;
    const section = page.querySelector(
      'aside[aria-labelledby="related-project"]',
    );
    expect(section?.querySelector("a")?.getAttribute("href")).toBe(
      "/projects/turistar",
    );
  });

  it.each(["general", "missing", "draft-project"])(
    "omits the project block for %s instead of generating a broken link",
    async (slug) => {
      const container = await createContainer();
      const html = await container.renderToString(postPage, {
        params: { slug },
      });
      const page = new JSDOM(html).window.document;
      expect(page.querySelector("#related-project")).toBeNull();
    },
  );

  it("lists only published notes assigned to the current project", async () => {
    const container = await createContainer();
    const html = await container.renderToString(projectPage, {
      params: { slug: "turistar" },
    });
    const page = new JSDOM(html).window.document;
    const links = page.querySelectorAll(
      'aside[aria-labelledby="related-notes"] li a',
    );
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute("href")).toBe("/posts/related");
    const image = page.querySelector("article .prose picture img");
    expect(image?.getAttribute("alt")).toBeTruthy();
    expect(image?.getAttribute("srcset")).toMatch(/\d+w/);
    expect(page.querySelector("[data-carousel]")).toBeNull();
    expect(page.querySelector("#product-presentation")).toBeNull();
  });

  it("omits related notes and a demo when neither is provided", async () => {
    const container = await createContainer();
    const html = await container.renderToString(projectPage, {
      params: { slug: "skills" },
    });
    const page = new JSDOM(html).window.document;
    expect(page.querySelector("#related-notes")).toBeNull();
    expect(page.querySelectorAll("article .prose img")).toHaveLength(0);
    expect(page.querySelector("[data-carousel]")).toBeNull();
  });
});
