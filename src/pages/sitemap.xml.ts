import { getComponents } from "@/lib/components";
import { getPosts } from "@/lib/posts";
import { getProjects } from "@/lib/projects";
import { siteUrl } from "@/lib/site";

type SitemapEntry = {
  path: string;
  lastmod?: string;
};

const latest = (dates: (string | undefined)[]) =>
  dates
    .filter((date): date is string => Boolean(date))
    .sort()
    .at(-1);

export async function GET() {
  const components = await getComponents();
  const posts = await getPosts();
  const projects = await getProjects();

  const entries: SitemapEntry[] = [
    { path: "" },
    { path: "/about" },
    { path: "/posts", lastmod: latest(posts.map(({ data }) => data.date)) },
    {
      path: "/projects",
      lastmod: latest(projects.map(({ data }) => data.date)),
    },
    {
      path: "/components",
      lastmod: latest(components.map(({ data }) => data.date)),
    },
    ...components.map(({ id, data }) => ({
      path: `/components/${id}`,
      lastmod: data.date,
    })),
    ...posts.map(({ id, data }) => ({
      path: `/posts/${id}`,
      lastmod: data.date,
    })),
    ...projects.map(({ id, data }) => ({
      path: `/projects/${id}`,
      lastmod: data.date,
    })),
  ];
  const escapeXml = (value: string) =>
    value.replace(/[<>&"']/g, (char) => `&#${char.charCodeAt(0)};`);
  const urls = entries
    .map(
      ({ path, lastmod }) =>
        `<url><loc>${escapeXml(`${siteUrl}${path}`)}</loc>${
          lastmod ? `<lastmod>${escapeXml(lastmod)}</lastmod>` : ""
        }</url>`,
    )
    .join("\n");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    {
      headers: { "content-type": "application/xml; charset=utf-8" },
    },
  );
}
