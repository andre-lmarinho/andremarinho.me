import { type CollectionEntry, getCollection, getEntry } from "astro:content";

export type Component = {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  body: string;
  filePath?: string;
};

export function toComponent({
  id,
  data,
  body,
  filePath,
}: CollectionEntry<"components">): Component {
  return {
    slug: id,
    title: data.title,
    description: data.description,
    date: data.date ?? "",
    tags: data.tags,
    body: body ?? "",
    filePath,
  };
}

export async function getComponents() {
  const entries = await getCollection("components");

  return entries
    .map(toComponent)
    .sort((a, b) => a.title.localeCompare(b.title));
}

export async function getComponent(slug: string) {
  const entry = await getEntry("components", slug);

  return entry ? toComponent(entry) : null;
}
