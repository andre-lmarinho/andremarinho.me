import { createOpenGraphImage } from "@/components/seo/opengraph";
import { getProject, getProjects } from "@/lib/projects";

const illustrations = import.meta.glob<{ renderOpenGraphSvg: () => string }>(
  "/src/content/projects/*/art.ts",
  { eager: true },
);

export async function getStaticPaths() {
  return (await getProjects()).map(({ slug }) => ({ params: { slug } }));
}

export async function GET({ params }: { params: { slug?: string } }) {
  const project = params.slug ? await getProject(params.slug) : null;
  if (!project) return new Response(null, { status: 404 });
  const illustration =
    illustrations[
      `/src/content/projects/${project.slug}/art.ts`
    ]?.renderOpenGraphSvg();
  return createOpenGraphImage({
    title: project.title,
    description: project.summary,
    illustration,
    path: `/projects/${project.slug}`,
  });
}
