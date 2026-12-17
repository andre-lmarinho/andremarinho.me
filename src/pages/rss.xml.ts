import { createSatteriMarkdownProcessor } from "@astrojs/markdown-satteri";
import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { contentPath, getPosts } from "@/lib/content";
import { exportMdx } from "@/lib/markdown/export-mdx";
import { absoluteUrl, siteUrl } from "@/lib/site";

async function renderFeedContent(body: string, canonicalUrl: string) {
  const processor = await createSatteriMarkdownProcessor({
    syntaxHighlight: false,
    features: { smartPunctuation: false },
    hastPlugins: [
      {
        name: "absolute-feed-urls",
        element: {
          filter: ["a", "img"],
          visit(node, context) {
            for (const property of node.tagName === "a" ? ["href"] : ["src"]) {
              const value = node.properties[property];
              if (typeof value === "string") {
                context.setProperty(
                  node,
                  property,
                  new URL(value, canonicalUrl).href,
                );
              }
            }
          },
        },
      },
    ],
  });

  return (await processor.render(body)).code;
}

export async function GET({ site }: APIContext) {
  const posts = await getPosts();
  const items = await Promise.all(
    posts.map(async (post) => {
      const link = absoluteUrl(contentPath(post));

      return {
        title: post.data.title,
        description: post.data.description,
        link,
        ...(post.data.date && {
          pubDate: new Date(`${post.data.date}T00:00:00Z`),
        }),
        categories: post.data.tags,
        content: await renderFeedContent(await exportMdx(post), link),
      };
    }),
  );

  return rss({
    title: "André Marinho - Posts",
    description:
      "Notes by André Marinho on software he builds, bugs he investigates, and decisions he would make differently. Each item has the full post.",
    site: site ?? new URL(siteUrl),
    trailingSlash: false,
    customData: "<language>en-us</language>",
    items,
  });
}
