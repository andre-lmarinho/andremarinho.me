import overview from "@/content/llms.md?raw";
import { getComponents, getPosts, getProjects } from "@/lib/content";
import { renderContentMarkdown } from "@/lib/markdown/document";
import { email, siteDescription, siteName, siteUrl, socials } from "@/lib/site";

export async function GET() {
  const entries = [
    ...(await getProjects()),
    ...(await getComponents()),
    ...(await getPosts()),
  ];
  const documents = await Promise.all(
    entries.map((entry) => renderContentMarkdown(entry, "aggregate")),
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
