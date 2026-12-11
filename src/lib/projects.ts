import { type CollectionEntry, getCollection, getEntry } from "astro:content";
import type { ImageMetadata } from "astro";
import { isPublished } from "./content";
import { siteUrl } from "./site";

export type Project = {
  slug: string;
  title: string;
  summary: string;
  seoDescription: string;
  date: string;
  tags: string[];
  category: CollectionEntry<"projects">["data"]["category"];
  image: { src: ImageMetadata; alt: string };
  link: string;
  body: string;
};

const covers = import.meta.glob<ImageMetadata>(
  "/src/content/projects/*/cover.webp",
  { eager: true, import: "default" },
);
const contentImages = import.meta.glob<ImageMetadata>(
  [
    "/src/content/projects/*/*.{avif,jpeg,jpg,png,webp}",
    "!/src/content/projects/*/cover.webp",
  ],
  { import: "default" },
);

export async function getProjectImages(slug: string) {
  const directory = `/src/content/projects/${slug}/`;
  return Object.fromEntries(
    await Promise.all(
      Object.entries(contentImages)
        .filter(([path]) => path.startsWith(directory))
        .map(async ([path, load]) => [
          `./${path.slice(directory.length)}`,
          await load(),
        ]),
    ),
  );
}

export async function getProjectMarkdown(project: Project) {
  const images = await getProjectImages(project.slug);
  return project.body
    .trim()
    .replace(
      /(!\[[^\]\n]*\]\()(\.\/[^\s)]+)(\))/g,
      (image, before: string, path: string, after: string) =>
        images[path]
          ? `${before}${new URL(images[path].src, siteUrl)}${after}`
          : image,
    );
}

function toProject({ id, data, body }: CollectionEntry<"projects">): Project {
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
