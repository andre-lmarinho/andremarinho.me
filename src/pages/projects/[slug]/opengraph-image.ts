import type { CollectionEntry } from "astro:content";
import { createOpenGraphImage } from "@/components/seo/opengraph";
import { contentPath, getProjects } from "@/lib/content";

const illustrations = import.meta.glob<{ renderOpenGraphSvg: () => string }>(
  "/src/content/projects/*/art.ts",
  { eager: true },
);

export async function getStaticPaths() {
  return (await getProjects()).map((entry) => ({
    params: { slug: entry.id },
    props: { entry },
  }));
}

export function GET({
  props: { entry: project },
}: {
  props: { entry: CollectionEntry<"projects"> };
}) {
  const illustration =
    illustrations[
      `/src/content/projects/${project.id}/art.ts`
    ]?.renderOpenGraphSvg();
  return createOpenGraphImage({
    title: project.data.title,
    description: project.data.summary,
    illustration,
    path: contentPath(project),
  });
}
