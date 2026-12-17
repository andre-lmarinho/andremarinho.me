// @vitest-environment node
import type { CollectionEntry } from "astro:content";
import { expect, it } from "vitest";
import { siteUrl } from "@/lib/site";
import { getContentMetadata } from "../metadata";
import { contentJsonLd, profileJsonLd, websiteJsonLd } from "../seo";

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

const component = {
  id: "example",
  collection: "components",
  body: "The content.",
  data: {
    title: "Example",
    description: "An interactive component.",
    date: "2026-07-17",
    tags: ["astro", "testing"],
  },
} satisfies CollectionEntry<"components">;

it("uses the same identified person for the profile, site, and content authors", () => {
  const person = profileJsonLd.mainEntity;
  expect(profileJsonLd.url).toBe(`${siteUrl}/about`);
  expect(person["@id"]).toBe(`${siteUrl}/#person`);
  expect(person.url).toBe(profileJsonLd.url);
  expect(websiteJsonLd.author).toEqual(person);
  expect(contentJsonLd(post).author).toEqual(person);
  expect(contentJsonLd(project).author).toEqual(person);
  expect(contentJsonLd(component).author).toEqual(person);
});

it("describes project cases as articles with topics, not source code or product identities", () => {
  for (const entry of [
    project,
    { ...project, data: { ...project.data, tags: [] } },
  ]) {
    const schema = contentJsonLd(entry);
    expect(schema["@type"]).toBe("Article");
    expect(schema.headline).toBe(entry.data.title);
    expect(schema.keywords).toEqual(entry.data.tags);
    expect(schema).not.toHaveProperty("programmingLanguage");
    expect(schema).not.toHaveProperty("sameAs");
  }
});

it("describes components as technical articles with code context", () => {
  const schema = contentJsonLd(component);
  expect(schema["@type"]).toBe("TechArticle");
  expect(schema.headline).toBe(component.data.title);
  expect(schema.description).toBe(component.data.description);
  expect(schema.datePublished).toBe(component.data.date);
  expect(schema.dateModified).toBe(component.data.date);
  expect(schema.isPartOf).toEqual({
    "@type": "CollectionPage",
    name: "Components",
    url: `${siteUrl}/components`,
  });
  expect(schema.about).toMatchObject({
    "@type": "SoftwareSourceCode",
    name: "Example component",
  });
});

it("includes the Open Graph image and topics for every collection", () => {
  for (const entry of [post, project, component]) {
    const schema = contentJsonLd(entry);
    expect(schema.image).toBe(
      `${siteUrl}/${entry.collection}/example/opengraph-image`,
    );
    expect(schema.keywords).toEqual(entry.data.tags);
  }
});

it("includes publication dates when available", () => {
  expect(contentJsonLd(post).datePublished).toBe(post.data.date);
  expect(contentJsonLd(post)).not.toHaveProperty("dateModified");
  expect(contentJsonLd(project).datePublished).toBe(project.data.date);
  expect(
    contentJsonLd({ ...post, data: { ...post.data, date: undefined } }),
  ).not.toHaveProperty("datePublished");
  expect(
    contentJsonLd({
      ...project,
      data: { ...project.data, date: undefined },
    }),
  ).not.toHaveProperty("datePublished");
  expect(
    contentJsonLd({
      ...component,
      data: { ...component.data, date: undefined },
    }),
  ).not.toHaveProperty("dateModified");
});

it("preserves canonical URLs and identifies the profile as the content author", () => {
  for (const entry of [post, project, component]) {
    const result = getContentMetadata(entry);
    const { collection } = entry;
    expect(result.canonical).toBe(`/${collection}/example`);
    expect(result.markdown).toBe(`/${collection}/example/index.md`);
    expect(result.authors).toEqual([
      { name: profileJsonLd.mainEntity.name, url: `${siteUrl}/about` },
    ]);
    expect(result.openGraph).toMatchObject({
      type: "article",
      publishedTime: entry.data.date,
      authors: [`${siteUrl}/about`],
    });
  }
});

it("omits unavailable publication dates from page metadata", () => {
  const entries = [
    { ...post, data: { ...post.data, date: undefined } },
    { ...project, data: { ...project.data, date: undefined } },
    { ...component, data: { ...component.data, date: undefined } },
  ];
  for (const entry of entries) {
    expect(getContentMetadata(entry).openGraph.publishedTime).toBeUndefined();
  }
});

it("uses the project Open Graph card for metadata and structured data", () => {
  expect(getContentMetadata(project).openGraph.image).toEqual({
    url: "/projects/example/opengraph-image",
    type: "image/png",
    width: 1200,
    height: 630,
    alt: "Example - André Marinho",
  });
  expect(contentJsonLd(project).image).toBe(
    `${siteUrl}/projects/example/opengraph-image`,
  );
});
