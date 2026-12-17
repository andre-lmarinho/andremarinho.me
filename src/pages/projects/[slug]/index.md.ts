import { getEntry } from "astro:content";
import { exportMdx } from "@/lib/markdown/export-mdx";
import { getProjects } from "@/lib/projects";
import { siteName, siteUrl } from "@/lib/site";

export async function getStaticPaths() {
  return (await getProjects()).map(({ id }) => ({ params: { slug: id } }));
}

export async function GET({ params }: { params: { slug?: string } }) {
  const { slug } = params;
  if (!slug) return new Response(null, { status: 404 });
  const project = await getEntry("projects", slug);
  if (!project) return new Response(null, { status: 404 });

  return new Response(
    `# ${project.data.title}\n\n> ${project.data.seoDescription}\n\nBy [${siteName}](${siteUrl}/about)\n\n${project.data.date ? `Published: ${project.data.date}\n\n` : ""}${await exportMdx(project)}\n`,
    {
      headers: {
        "content-type": "text/markdown; charset=utf-8",
        Link: `<${siteUrl}/projects/${slug}>; rel="canonical", <${siteUrl}/llms.txt>; rel="describedby"`,
      },
    },
  );
}
