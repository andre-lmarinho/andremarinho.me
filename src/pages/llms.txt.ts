import overview from "@/content/llms.md?raw";
import {
  type ContentEntry,
  contentDescription,
  contentMarkdownPath,
  getComponents,
  getPosts,
  getProjects,
} from "@/lib/content";
import {
  absoluteUrl,
  email,
  siteDescription,
  siteName,
  siteUrl,
  socials,
} from "@/lib/site";

const entryLine = (entry: ContentEntry) =>
  `- [${entry.data.title}](${absoluteUrl(contentMarkdownPath(entry))}): ${contentDescription(entry)}`;

export async function GET() {
  const components = await getComponents();
  const posts = await getPosts();
  const projects = await getProjects();

  const body = `# ${siteName}

> ${siteDescription}

${overview.trim()}

## Full context

- [Complete professional context](${siteUrl}/llms-full.txt): Public overview and complete published project cases, components, and posts in one file.

## Projects

${projects.map(entryLine).join("\n")}

## Writing

${posts.map(entryLine).join("\n")}

## Components

${components.map(entryLine).join("\n")}

## Contact

- [Email](mailto:${email}): Professional contact.
${socials
  .slice(0, 2)
  .map(({ label, href }) => `- [${label}](${href}): ${siteName} on ${label}.`)
  .join("\n")}
`;

  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
