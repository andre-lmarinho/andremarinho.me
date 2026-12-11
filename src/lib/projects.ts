import { type CollectionEntry, getCollection, getEntry } from "astro:content";
import type { ImageMetadata } from "astro";
import { isPublished } from "./content";

export type Project = {
  slug: string;
  title: string;
  summary: string;
  seoDescription: string;
  date: string;
  tags: string[];
  category: CollectionEntry<"projects">["data"]["category"];
  image: { src: ImageMetadata; alt: string };
  demo?: { src: ImageMetadata; alt: string; caption: string };
  link: string;
  body: string;
};

const covers = import.meta.glob<ImageMetadata>(
  "/src/content/projects/*/cover.webp",
  { eager: true, import: "default" },
);
const demos = import.meta.glob<ImageMetadata>(
  "/src/content/projects/*/demo.webp",
  { eager: true, import: "default" },
);

function toProject({ id, data, body }: CollectionEntry<"projects">): Project {
  const demo = demos[`/src/content/projects/${id}/demo.webp`];
  if (data.demo && !demo)
    throw new Error(`Missing demo.webp for project: ${id}`);

  return {
    slug: id,
    title: data.title,
    summary: data.summary,
    seoDescription: data.seoDescription,
    date: data.date ?? "",
    tags: data.tags,
    category: data.category,
    image: {
      src: covers[`/src/content/projects/${id}/cover.webp`],
      alt: data.alt,
    },
    demo: data.demo ? { src: demo, ...data.demo } : undefined,
    link: data.link ?? "",
    body: body ?? "",
  };
}

export async function getProjects() {
  const entries = await getCollection("projects");
  return entries
    .map(toProject)
    .filter((project) => isPublished(project.date))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export async function getProject(slug: string) {
  const entry = await getEntry("projects", slug);
  if (!entry) return null;
  const project = toProject(entry);
  return isPublished(project.date) ? project : null;
}
