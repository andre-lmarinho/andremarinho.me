import { type CollectionEntry, getCollection } from "astro:content";

export type Post = {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  project?: string;
  body: string;
  filePath?: string;
};

export function toPost({
  id,
  data,
  body,
  filePath,
}: CollectionEntry<"posts">): Post {
  const content = body ?? "";
  return {
    slug: id,
    title: data.title,
    description: data.description,
    date: data.date ?? "",
    tags: data.tags,
    project: data.project,
    body: content,
    filePath,
  };
}

export async function getPosts() {
  const entries = await getCollection("posts");
  return entries.map(toPost).sort((a, b) => b.date.localeCompare(a.date));
}

export async function getPost(slug: string) {
  const [entry] = await getCollection("posts", ({ id }) => id === slug);
  return entry ? toPost(entry) : null;
}
