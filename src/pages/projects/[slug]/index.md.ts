import { type ContentEntry, getProjects } from "@/lib/content";
import { contentMarkdownResponse } from "@/lib/markdown/document";

export async function getStaticPaths() {
  return (await getProjects()).map((entry) => ({
    params: { slug: entry.id },
    props: { entry },
  }));
}

export function GET({ props }: { props: { entry: ContentEntry } }) {
  return contentMarkdownResponse(props.entry);
}
