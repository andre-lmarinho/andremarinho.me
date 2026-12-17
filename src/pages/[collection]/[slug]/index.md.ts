import { type ContentEntry, contentPath, getAllContent } from "@/lib/content";
import { renderContentMarkdown } from "@/lib/markdown/document";
import { absoluteUrl, siteUrl } from "@/lib/site";

export async function getStaticPaths() {
  return (await getAllContent()).map((entry) => ({
    params: { collection: entry.collection, slug: entry.id },
    props: { entry },
  }));
}

export async function GET({ props }: { props: { entry: ContentEntry } }) {
  const { entry } = props;
  const markdown = await renderContentMarkdown(entry, "standalone");

  return new Response(`${markdown}\n`, {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      Link: `<${absoluteUrl(contentPath(entry))}>; rel="canonical", <${siteUrl}/llms.txt>; rel="describedby"`,
    },
  });
}
