import { getComponent, getComponents } from "@/lib/components";
import { exportMdx } from "@/lib/markdown/export-mdx";
import { siteName, siteUrl } from "@/lib/site";

export async function getStaticPaths() {
  return (await getComponents()).map(({ slug }) => ({
    params: { slug },
  }));
}

export async function GET({ params }: { params: { slug?: string } }) {
  const { slug } = params;
  if (!slug) return new Response(null, { status: 404 });

  const component = await getComponent(slug);
  if (!component) return new Response(null, { status: 404 });

  return new Response(
    `# ${component.title}\n\n> ${component.description}\n\nBy [${siteName}](${siteUrl}/about)\n\n${await exportMdx(component)}\n`,
    {
      headers: {
        "content-type": "text/markdown; charset=utf-8",
        Link: `<${siteUrl}/components/${slug}>; rel="canonical", <${siteUrl}/llms.txt>; rel="describedby"`,
      },
    },
  );
}
