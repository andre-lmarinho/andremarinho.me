import { createOpenGraphImage } from "@/components/seo/opengraph";
import { getComponent, getComponents } from "@/lib/components";

export async function getStaticPaths() {
  return (await getComponents()).map(({ slug }) => ({
    params: { slug },
  }));
}

export async function GET({ params }: { params: { slug?: string } }) {
  const component = params.slug ? await getComponent(params.slug) : null;

  if (!component) return new Response(null, { status: 404 });

  return createOpenGraphImage({
    title: component.title,
    description: component.description,
    path: `/components/${component.slug}`,
  });
}
