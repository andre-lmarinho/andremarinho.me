import { getEntry } from "astro:content";
import { createOpenGraphImage } from "@/components/seo/opengraph";
import { contentPath, getProjects } from "@/lib/content";

const illustrations = import.meta.glob<{ renderOpenGraphSvg: () => string }>(
  "/src/content/projects/*/art.ts",
  { eager: true },
);

export async function getStaticPaths() {
  return (await getProjects()).map(({ id }) => ({ params: { slug: id } }));
}

export async function GET({ params }: { params: { slug?: string } }) {
  const project = params.slug
    ? await getEntry("projects", params.slug)
    : undefined;
  if (!project) return new Response(null, { status: 404 });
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
