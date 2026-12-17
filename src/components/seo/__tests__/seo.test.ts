// @vitest-environment node
import type { CollectionEntry } from "astro:content";
import { expect, it } from "vitest";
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

const post = {
  id: "example",
  collection: "posts",
  body: "The content.",
  data: {
    title: "Example",
    description: "A technical decision.",
    date: "2026-07-17",
    tags: ["astro", "testing"],
  },
} satisfies CollectionEntry<"posts">;

const project = {
  id: "example",
  collection: "projects",
  body: "The content.",
  data: {
    title: "Example",
    summary: "A brief summary.",
    seoDescription: "A technical decision.",
    date: "2026-07-17",
    tags: ["astro", "testing"],
    category: "case-study",
  },
} satisfies CollectionEntry<"projects">;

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
  for (const entry of [
    project,
    { ...project, data: { ...project.data, tags: [] } },
  ]) {
    const schema = projectJsonLd(entry);
    expect(schema["@type"]).toBe("Article");
    expect(schema.headline).toBe(entry.data.title);
    expect(schema.keywords).toEqual(entry.data.tags);
    expect(schema).not.toHaveProperty("programmingLanguage");
    expect(schema).not.toHaveProperty("sameAs");
  }
});

it("includes publication dates when available", () => {
  expect(postJsonLd(post).datePublished).toBe(post.data.date);
  expect(postJsonLd(post)).not.toHaveProperty("dateModified");
  expect(projectJsonLd(project).datePublished).toBe(project.data.date);
  expect(
    postJsonLd({ ...post, data: { ...post.data, date: undefined } }),
  ).not.toHaveProperty("datePublished");
  expect(
    projectJsonLd({
      ...project,
      data: { ...project.data, date: undefined },
    }),
  ).not.toHaveProperty("datePublished");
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
      publishedTime: post.data.date,
      authors: [`${siteUrl}/about`],
    });
  }
});

it("omits unavailable publication dates from page metadata", () => {
  expect(
    postMetadata({ ...post, data: { ...post.data, date: undefined } }).openGraph
      .publishedTime,
  ).toBeUndefined();
  expect(
    projectMetadata({
      ...project,
      data: { ...project.data, date: undefined },
    }).openGraph.publishedTime,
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
