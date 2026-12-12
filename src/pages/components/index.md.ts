import { getComponents } from "@/lib/components";
import { componentsMetadata } from "@/lib/metadata";
import { siteName, siteUrl } from "@/lib/site";

export async function GET() {
  const components = await getComponents();

  return new Response(
    `# Components

> ${componentsMetadata.description}

By [${siteName}](${siteUrl}/about)

${components
  .map(
    ({ title, slug, description }) =>
      `- [${title}](${siteUrl}/components/${slug}/index.md): ${description}`,
  )
  .join("\n")}
`,
    {
      headers: {
        "content-type": "text/markdown; charset=utf-8",
        Link: `<${siteUrl}/components>; rel="canonical", <${siteUrl}/llms.txt>; rel="describedby"`,
      },
    },
  );
}
