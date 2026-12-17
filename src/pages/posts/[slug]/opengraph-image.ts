import type { CollectionEntry } from "astro:content";
import { createOpenGraphImage } from "@/components/seo/opengraph";
import { contentPath, getPosts } from "@/lib/content";

export async function getStaticPaths() {
  return (await getPosts()).map((entry) => ({
    params: { slug: entry.id },
    props: { entry },
  }));
}

export function GET({
  props: { entry: post },
}: {
  props: { entry: CollectionEntry<"posts"> };
}) {
  return createOpenGraphImage({
    title: post.data.title,
    path: contentPath(post),
  });
}
