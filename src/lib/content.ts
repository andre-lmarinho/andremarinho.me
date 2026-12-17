import { type CollectionEntry, getCollection } from "astro:content";

export type ContentEntry = CollectionEntry<"posts" | "projects" | "components">;

export function contentPath({ collection, id }: ContentEntry) {
  return `/${collection}/${id}`;
}

export function contentMarkdownPath(entry: ContentEntry) {
  return `${contentPath(entry)}/index.md`;
}

export function contentImagePath(entry: ContentEntry) {
  return `${contentPath(entry)}/opengraph-image`;
}

export function contentDescription(entry: ContentEntry) {
  return entry.collection === "projects"
    ? entry.data.seoDescription
    : entry.data.description;
}

export async function getPosts() {
  const entries = await getCollection("posts");
  return entries.sort((a, b) =>
    (b.data.date ?? "").localeCompare(a.data.date ?? ""),
  );
}

export async function getProjects() {
  const entries = await getCollection("projects");
  return entries.sort((a, b) =>
    (b.data.date ?? "").localeCompare(a.data.date ?? ""),
  );
}

export async function getComponents() {
  const entries = await getCollection("components");
  return entries.sort((a, b) => a.data.title.localeCompare(b.data.title));
}

export async function getAllContent(): Promise<ContentEntry[]> {
  return [
    ...(await getProjects()),
    ...(await getComponents()),
    ...(await getPosts()),
  ];
}
