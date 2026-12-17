import overview from "@/content/llms.md?raw";
import { getAllContent } from "@/lib/content";
import { renderContentMarkdown } from "@/lib/markdown/document";
import { siteUrl } from "@/lib/site";

export async function GET() {
  const entries = await getAllContent();
  const documents = await Promise.all(
    entries.map((entry) => renderContentMarkdown(entry, "aggregate")),
  );

  return new Response(
    `${overview.trim()}

## Full content

All published project cases, components, and posts follow in full, each with its source URL.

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
