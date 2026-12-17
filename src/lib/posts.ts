import { getCollection } from "astro:content";

export async function getPosts() {
  const entries = await getCollection("posts");
  return entries.sort((a, b) =>
    (b.data.date ?? "").localeCompare(a.data.date ?? ""),
  );
}
