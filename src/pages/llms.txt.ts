import overview from "@/content/llms.md?raw";
import { getComponents } from "@/lib/components";
import { getPosts } from "@/lib/posts";
import { getProjects } from "@/lib/projects";
import { email, siteDescription, siteName, siteUrl, socials } from "@/lib/site";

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

${projects
  .map(
    ({ id, data }) =>
      `- [${data.title}](${siteUrl}/projects/${id}/index.md): ${data.seoDescription}`,
  )
  .join("\n")}

## Writing

${posts
  .map(
    ({ id, data }) =>
      `- [${data.title}](${siteUrl}/posts/${id}/index.md): ${data.description}`,
  )
  .join("\n")}

## Components

${components
  .map(
    ({ id, data }) =>
      `- [${data.title}](${siteUrl}/components/${id}/index.md): ${data.description}`,
  )
  .join("\n")}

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
