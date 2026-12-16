import { type CollectionEntry, getCollection, getEntry } from "astro:content";

export type Project = {
  slug: string;
  title: string;
  summary: string;
  seoDescription: string;
  date: string;
  tags: string[];
  category: CollectionEntry<"projects">["data"]["category"];
  link: string;
  body: string;
  filePath?: string;
};

export function toProject({
  id,
  data,
  body,
  filePath,
}: CollectionEntry<"projects">): Project {
  return {
    slug: id,
    title: data.title,
    summary: data.summary,
    seoDescription: data.seoDescription,
    date: data.date ?? "",
    tags: data.tags,
    category: data.category,
    link: data.link ?? "",
    body: body ?? "",
    filePath,
  };
}

export async function getProjects() {
  const entries = await getCollection("projects");
  return entries.map(toProject).sort((a, b) => b.date.localeCompare(a.date));
}

export async function getProject(slug: string) {
  const entry = await getEntry("projects", slug);
  return entry ? toProject(entry) : null;
}
