import { getPosts } from "@/lib/content";
import { contentMarkdownResponse } from "@/lib/markdown/document";

export async function getStaticPaths() {
  return (await getPosts()).map(({ id }) => ({ params: { slug: id } }));
}

export async function GET({ params }: { params: { slug?: string } }) {
  return contentMarkdownResponse("posts", params.slug);
}
