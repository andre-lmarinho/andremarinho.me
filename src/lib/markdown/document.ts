import {
  type ContentEntry,
  contentDescription,
  contentPath,
} from "@/lib/content";
import { absoluteUrl, siteUrl } from "@/lib/site";
import { exportMdx } from "./export-mdx";

export async function renderContentMarkdown(
  entry: ContentEntry,
  context: "standalone" | "aggregate",
) {
  const { data } = entry;
  // In llms-full the documents lose their own URL, so each one states its source.
  const aggregate = context === "aggregate";
  const published =
    aggregate || entry.collection !== "components" ? data.date : undefined;

  return [
    `# ${data.title}`,
    `> ${contentDescription(entry)}`,
    `By [André Marinho](${siteUrl}/about)${published ? `\n\nPublished: ${published}` : ""}`,
    ...(aggregate ? [`Source: ${absoluteUrl(contentPath(entry))}`] : []),
    ...(entry.collection === "projects" && entry.data.link
      ? [`Project link: <${entry.data.link}>`]
      : []),
    await exportMdx(entry),
  ].join("\n\n");
}
