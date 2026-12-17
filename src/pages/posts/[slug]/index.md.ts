import { getEntry } from "astro:content";
import { exportMdx } from "@/lib/markdown/export-mdx";
import { getPosts } from "@/lib/posts";
import { siteName, siteUrl } from "@/lib/site";

export async function getStaticPaths() {
  return (await getPosts()).map(({ id }) => ({ params: { slug: id } }));
}

export async function GET({ params }: { params: { slug?: string } }) {
  const { slug } = params;
  if (!slug) return new Response(null, { status: 404 });
  const post = await getEntry("posts", slug);
  if (!post) return new Response(null, { status: 404 });

  return new Response(
    `# ${post.data.title}\n\n> ${post.data.description}\n\nBy [${siteName}](${siteUrl}/about)\n\n${post.data.date ? `Published: ${post.data.date}\n\n` : ""}${await exportMdx(post)}\n`,
    {
      headers: {
        "content-type": "text/markdown; charset=utf-8",
        Link: `<${siteUrl}/posts/${slug}>; rel="canonical", <${siteUrl}/llms.txt>; rel="describedby"`,
      },
    },
  );
}
