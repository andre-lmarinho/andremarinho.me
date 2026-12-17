import { getEntry } from "astro:content";
import { getComponents } from "@/lib/components";
import { exportMdx } from "@/lib/markdown/export-mdx";
import { siteName, siteUrl } from "@/lib/site";

export async function getStaticPaths() {
  return (await getComponents()).map(({ id }) => ({
    params: { slug: id },
  }));
}

export async function GET({ params }: { params: { slug?: string } }) {
  const { slug } = params;
  if (!slug) return new Response(null, { status: 404 });

  const component = await getEntry("components", slug);
  if (!component) return new Response(null, { status: 404 });

  return new Response(
    `# ${component.data.title}\n\n> ${component.data.description}\n\nBy [${siteName}](${siteUrl}/about)\n\n${await exportMdx(component)}\n`,
    {
      headers: {
        "content-type": "text/markdown; charset=utf-8",
        Link: `<${siteUrl}/components/${slug}>; rel="canonical", <${siteUrl}/llms.txt>; rel="describedby"`,
      },
    },
  );
}
