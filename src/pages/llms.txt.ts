import overview from "@/content/llms.md?raw";
import {
  type ContentEntry,
  contentDescription,
  contentPath,
  getComponents,
  getPosts,
  getProjects,
} from "@/lib/content";
import { absoluteUrl, siteUrl } from "@/lib/site";

const entryLine = (entry: ContentEntry) =>
  `- [${entry.data.title}](${absoluteUrl(contentPath(entry))}/index.md): ${contentDescription(entry)}`;

export async function GET() {
  const components = await getComponents();
  const posts = await getPosts();
  const projects = await getProjects();

  const body = `${overview.trim()}

## Full context

- [Complete professional context](${siteUrl}/llms-full.txt): Public overview and complete published project cases, components, and posts in one file.

## Projects

${projects.map(entryLine).join("\n")}

## Writing

${posts.map(entryLine).join("\n")}

## Components

${components.map(entryLine).join("\n")}
`;

  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
