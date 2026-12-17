import { getEntry } from "astro:content";
import { createOpenGraphImage } from "@/components/seo/opengraph";
import { contentPath, getComponents } from "@/lib/content";

export async function getStaticPaths() {
  return (await getComponents()).map(({ id }) => ({
    params: { slug: id },
  }));
}

export async function GET({ params }: { params: { slug?: string } }) {
  const component = params.slug
    ? await getEntry("components", params.slug)
    : undefined;

  if (!component) return new Response(null, { status: 404 });

  return createOpenGraphImage({
    title: component.data.title,
    description: component.data.description,
    path: contentPath(component),
  });
}
