import { getCollection } from "astro:content";

export async function getComponents() {
  const entries = await getCollection("components");
  return entries.sort((a, b) => a.data.title.localeCompare(b.data.title));
}
