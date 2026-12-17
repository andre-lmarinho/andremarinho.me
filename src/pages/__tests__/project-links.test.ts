// @vitest-environment node

import { getEntry } from "astro:content";
import mdxRenderer from "@astrojs/mdx/server.js";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { JSDOM } from "jsdom";
import { describe, expect, it, vi } from "vitest";
import Article from "@/components/content/__tests__/article.mdx";
import Turistar from "@/content/projects/turistar/index.mdx";
import { getPosts } from "@/lib/content";
import PostPage from "@/pages/posts/[slug]/index.astro";
import ProjectPage from "@/pages/projects/[slug]/index.astro";

// Vitest loads server factories; Astro check types page imports as components.
type ContainerComponent = Parameters<AstroContainer["renderToString"]>[0];
const postPage = PostPage as unknown as ContainerComponent;
const projectPage = ProjectPage as unknown as ContainerComponent;

const content = vi.hoisted(() => {
  const entry = (
    collection: "posts" | "projects",
    id: string,
    data: Record<string, unknown>,
  ) => ({
    id,
    collection,
    body: "The content.",
    data: {
      title: id,
      description: `About ${id}.`,
      summary: `About ${id}.`,
      seoDescription: `About the ${id} project.`,
      category: "case-study",
      tags: [],
      ...data,
    },
  });
  const published = "2026-07-17";
  return {
    posts: [
      entry("posts", "related", { date: published, project: "turistar" }),
      entry("posts", "general", { date: published }),
      entry("posts", "missing", { date: published, project: "missing" }),
      entry("posts", "undated", { project: "turistar" }),
      entry("posts", "other", { date: published, project: "other" }),
    ],
    projects: [
      entry("projects", "turistar", { date: published }),
      entry("projects", "other", { date: published }),
      entry("projects", "skills", { date: published }),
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
  it("reads the optional project field without requiring it on general posts", async () => {
    expect((await getEntry("posts", "related"))?.data.project).toBe("turistar");
    expect((await getEntry("posts", "general"))?.data.project).toBeUndefined();
    expect((await getPosts()).some((post) => post.id === "undated")).toBe(true);
  });

  it("links an article to its published project", async () => {
    const container = await createContainer();
    const html = await container.renderToString(postPage, {
      props: { entry: await getEntry("posts", "related") },
    });
    const page = new JSDOM(html).window.document;
    const section = page.querySelector(
      'aside[aria-labelledby="related-project"]',
    );
    expect(section?.querySelector("a")?.getAttribute("href")).toBe(
      "/projects/turistar",
    );
  });

  it.each(["general", "missing"])(
    "omits the project block for %s instead of generating a broken link",
    async (slug) => {
      const container = await createContainer();
      const html = await container.renderToString(postPage, {
        props: { entry: await getEntry("posts", slug) },
      });
      const page = new JSDOM(html).window.document;
      expect(page.querySelector("#related-project")).toBeNull();
    },
  );

  it("lists notes assigned to the current project", async () => {
    const container = await createContainer();
    const html = await container.renderToString(projectPage, {
      props: { entry: await getEntry("projects", "turistar") },
    });
    const page = new JSDOM(html).window.document;
    const links = page.querySelectorAll(
      'aside[aria-labelledby="related-notes"] li a',
    );
    expect(links).toHaveLength(2);
    expect(Array.from(links, (link) => link.getAttribute("href"))).toEqual([
      "/posts/related",
      "/posts/undated",
    ]);
    const image = page.querySelector("article .prose picture img");
    expect(image?.getAttribute("alt")).toBeTruthy();
    expect(image?.getAttribute("srcset")).toMatch(/\d+w/);
    expect(page.querySelector("[data-carousel]")).toBeNull();
    expect(page.querySelector("#product-presentation")).toBeNull();
  });

  it("omits related notes and a demo when neither is provided", async () => {
    const container = await createContainer();
    const html = await container.renderToString(projectPage, {
      props: { entry: await getEntry("projects", "skills") },
    });
    const page = new JSDOM(html).window.document;
    expect(page.querySelector("#related-notes")).toBeNull();
    expect(page.querySelectorAll("article .prose img")).toHaveLength(0);
    expect(page.querySelector("[data-carousel]")).toBeNull();
  });
});
