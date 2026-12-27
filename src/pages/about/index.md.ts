import about from "@/content/about.md?raw";
import { experience } from "@/lib/experience";
import { siteUrl } from "@/lib/site";

const roles = experience.map(
  ({ company, roles }) =>
    `### ${company}\n\n${roles
      .map(
        ({ title, start, end, tags }) =>
          `- **${title}** (${start} to ${end ?? "present"})${tags ? `: ${tags.join(", ")}` : ""}`,
      )
      .join("\n")}`,
);

export function GET() {
  const body = [
    "# About André Marinho",
    about.trim(),
    "## Experience",
    ...roles,
  ];

  return new Response(`${body.join("\n\n")}\n`, {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      Link: `<${siteUrl}/about>; rel="canonical", <${siteUrl}/llms.txt>; rel="describedby"`,
    },
  });
}
