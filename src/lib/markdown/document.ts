import { getEntry } from "astro:content";
import {
  type ContentEntry,
  contentDescription,
  contentPath,
} from "@/lib/content";
import { absoluteUrl, siteName, siteUrl } from "@/lib/site";
import { exportMdx } from "./export-mdx";

export async function renderContentMarkdown(
  entry: ContentEntry,
  context: "standalone" | "aggregate",
) {
  const { data } = entry;
  // Standalone component exports omit the publication date. The aggregate
  // context is embedded in llms-full, so it adds the source URL and includes
  // publication dates for every collection.
  const aggregate = context === "aggregate";
  const published =
    aggregate || entry.collection !== "components" ? data.date : undefined;

  return [
    `# ${data.title}`,
    `> ${contentDescription(entry)}`,
    `By [${siteName}](${siteUrl}/about)${published ? `\n\nPublished: ${published}` : ""}`,
    ...(aggregate ? [`Source: ${absoluteUrl(contentPath(entry))}`] : []),
    await exportMdx(entry),
  ].join("\n\n");
}

export async function contentMarkdownResponse(
  collection: ContentEntry["collection"],
  slug: string | undefined,
) {
  if (!slug) return new Response(null, { status: 404 });
  const entry = await getEntry(collection, slug);
  if (!entry) return new Response(null, { status: 404 });

  const markdown = await renderContentMarkdown(entry, "standalone");
  return new Response(`${markdown}\n`, {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      Link: `<${absoluteUrl(contentPath(entry))}>; rel="canonical", <${siteUrl}/llms.txt>; rel="describedby"`,
    },
  });
}
