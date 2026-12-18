import { contentPath, getAllContent } from "@/lib/content";
import { siteUrl } from "@/lib/site";

// No lastmod: entries only record when they were published, not when they changed.
export async function GET() {
  const paths = [
    "",
    "/about",
    "/posts",
    "/projects",
    "/components",
    "/components/showcase",
    ...(await getAllContent()).map(contentPath),
  ];
  const urls = paths
    .map((path) => `<url><loc>${siteUrl}${path}</loc></url>`)
    .join("\n");

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    {
      headers: { "content-type": "application/xml; charset=utf-8" },
    },
  );
}
