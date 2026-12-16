// @vitest-environment node
import { expect, it } from "vitest";
import type { Post } from "@/lib/posts";
import type { Project } from "@/lib/projects";
import { siteUrl } from "@/lib/site";
import {
  getPostMetadata as postMetadata,
  getProjectMetadata as projectMetadata,
} from "../metadata";
import {
  postJsonLd,
  profileJsonLd,
  projectJsonLd,
  websiteJsonLd,
} from "../seo";

const post: Post = {
  slug: "example",
  title: "Example",
  description: "A technical decision.",
  date: "2026-07-17",
  tags: ["astro", "testing"],
  body: "The content.",
};

const project: Project = {
  category: "case-study",
  slug: "example",
  title: "Example",
  summary: "A brief summary.",
  seoDescription: "A technical decision.",
  date: "2026-07-17",
  tags: ["astro", "testing"],
  link: "",
  image: {
    src: { src: "/cover.webp", width: 800, height: 600, format: "webp" },
    alt: "Cover image",
  },
  body: "The content.",
};

it("uses the same identified person for the profile, site, and content authors", () => {
  const person = profileJsonLd.mainEntity;
  expect(profileJsonLd.url).toBe(`${siteUrl}/about`);
  expect(person["@id"]).toBe(`${siteUrl}/#person`);
  expect(person.url).toBe(profileJsonLd.url);
  expect(websiteJsonLd.author).toEqual(person);
  expect(postJsonLd(post).author).toEqual(person);
  expect(projectJsonLd(project).author).toEqual(person);
});

it("describes project cases as articles with topics, not source code or product identities", () => {
  for (const entry of [project, { ...project, tags: [] }]) {
    const schema = projectJsonLd(entry);
    expect(schema["@type"]).toBe("Article");
    expect(schema.headline).toBe(entry.title);
    expect(schema.keywords).toEqual(entry.tags);
    expect(schema).not.toHaveProperty("programmingLanguage");
    expect(schema).not.toHaveProperty("sameAs");
  }
});

it("includes publication dates when available", () => {
  expect(postJsonLd(post).datePublished).toBe(post.date);
  expect(postJsonLd(post)).not.toHaveProperty("dateModified");
  expect(projectJsonLd(project).datePublished).toBe(project.date);
  expect(postJsonLd({ ...post, date: "" })).not.toHaveProperty("datePublished");
  expect(projectJsonLd({ ...project, date: "" })).not.toHaveProperty(
    "datePublished",
  );
});

it("preserves canonical URLs and identifies the profile as the content author", () => {
  for (const [result, section] of [
    [postMetadata(post), "posts"],
    [projectMetadata(project), "projects"],
  ] as const) {
    expect(result.canonical).toBe(`/${section}/example`);
    expect(result.markdown).toBe(`/${section}/example/index.md`);
    expect(result.authors).toEqual([
      { name: profileJsonLd.mainEntity.name, url: `${siteUrl}/about` },
    ]);
    expect(result.openGraph).toMatchObject({
      type: "article",
      publishedTime: post.date,
      authors: [`${siteUrl}/about`],
    });
  }
});

it("omits unavailable publication dates from page metadata", () => {
  expect(
    postMetadata({ ...post, date: "" }).openGraph.publishedTime,
  ).toBeUndefined();
  expect(
    projectMetadata({ ...project, date: "" }).openGraph.publishedTime,
  ).toBeUndefined();
});

it("uses the project Open Graph card for metadata and structured data", () => {
  expect(projectMetadata(project).openGraph.image).toEqual({
    url: "/projects/example/opengraph-image",
    type: "image/png",
    width: 1200,
    height: 630,
    alt: "Example - André Marinho",
  });
  expect(projectJsonLd(project).image).toBe(
    `${siteUrl}/projects/example/opengraph-image`,
  );
});
