import overview from "@/content/llms.md?raw";
import { getComponents } from "@/lib/components";
import { exportMdx } from "@/lib/markdown/export-mdx";
import { getPosts } from "@/lib/posts";
import { getProjects } from "@/lib/projects";
import { email, siteDescription, siteName, siteUrl, socials } from "@/lib/site";

export async function GET() {
  const documents = await Promise.all(
    (
      [
        ["projects", await getProjects()],
        ["components", await getComponents()],
        ["posts", await getPosts()],
      ] as const
    ).flatMap(([section, entries]) =>
      entries.map(async (entry) => {
        const description =
          "seoDescription" in entry.data
            ? entry.data.seoDescription
            : entry.data.description;
        const body = await exportMdx(entry);
        return `# ${entry.data.title}\n\n> ${description}\n\nBy [${siteName}](${siteUrl}/about)${entry.data.date ? `\n\nPublished: ${entry.data.date}` : ""}\n\nSource: ${siteUrl}/${section}/${entry.id}\n\n${body}`;
      }),
    ),
  );

  return new Response(
    `# ${siteName}

> ${siteDescription}

Public professional overview followed by the complete published project cases, components, and posts. Each document retains its source URL, evidence and limitations.

${overview.trim()}

## Contact

- [Email](mailto:${email})
${socials
  .slice(0, 2)
  .map(({ label, href }) => `- [${label}](${href})`)
  .join("\n")}

---

${documents.join("\n\n---\n\n")}
`,
    {
      headers: {
        "content-type": "text/plain; charset=utf-8",
        Link: `<${siteUrl}/llms.txt>; rel="describedby"`,
      },
    },
  );
}
