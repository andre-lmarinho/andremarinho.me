import type { CollectionEntry } from "astro:content";
import { createOpenGraphImage } from "@/components/seo/opengraph";
import { contentPath, getComponents } from "@/lib/content";

export async function getStaticPaths() {
  return (await getComponents()).map((entry) => ({
    params: { slug: entry.id },
    props: { entry },
  }));
}

export function GET({
  props: { entry: component },
}: {
  props: { entry: CollectionEntry<"components"> };
}) {
  return createOpenGraphImage({
    title: component.data.title,
    description: component.data.description,
    path: contentPath(component),
  });
}
