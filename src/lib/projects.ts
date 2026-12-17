import { getCollection } from "astro:content";

export async function getProjects() {
  const entries = await getCollection("projects");
  return entries.sort((a, b) =>
    (b.data.date ?? "").localeCompare(a.data.date ?? ""),
  );
}
