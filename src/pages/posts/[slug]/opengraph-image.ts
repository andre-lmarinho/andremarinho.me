import { getEntry } from "astro:content";
import { createOpenGraphImage } from "@/components/seo/opengraph";
import { contentPath, getPosts } from "@/lib/content";

export async function getStaticPaths() {
  return (await getPosts()).map(({ id }) => ({ params: { slug: id } }));
}

export async function GET({ params }: { params: { slug?: string } }) {
  const post = params.slug ? await getEntry("posts", params.slug) : undefined;
  if (!post) return new Response(null, { status: 404 });
  return createOpenGraphImage({
    title: post.data.title,
    path: contentPath(post),
  });
}
