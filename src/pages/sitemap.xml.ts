import { getComponents } from "@/lib/components";
import { getPosts } from "@/lib/posts";
import { getProjects } from "@/lib/projects";
import { siteUrl } from "@/lib/site";

type SitemapEntry = {
  path: string;
  lastmod?: string;
};

const latest = (dates: string[]) => dates.filter(Boolean).sort().at(-1);

export async function GET() {
  const components = await getComponents();
  const posts = await getPosts();
  const projects = await getProjects();

  const entries: SitemapEntry[] = [
    { path: "" },
    { path: "/about" },
    { path: "/posts", lastmod: latest(posts.map(({ date }) => date)) },
    { path: "/projects", lastmod: latest(projects.map(({ date }) => date)) },
    {
      path: "/components",
      lastmod: latest(components.map(({ date }) => date)),
    },
    ...components.map(({ slug, date }) => ({
      path: `/components/${slug}`,
      lastmod: date,
    })),
    ...posts.map(({ slug, date }) => ({
      path: `/posts/${slug}`,
      lastmod: date,
    })),
    ...projects.map(({ slug, date }) => ({
      path: `/projects/${slug}`,
      lastmod: date,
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
