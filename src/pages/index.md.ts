import { siteUrl } from "@/lib/site";
import { GET as llms } from "@/pages/llms.txt";

export async function GET() {
  return new Response(await (await llms()).text(), {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      Link: `<${siteUrl}/>; rel="canonical", <${siteUrl}/llms.txt>; rel="describedby"`,
    },
  });
}
