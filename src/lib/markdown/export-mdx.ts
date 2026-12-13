import type { ImageMetadata } from "astro";
import { mdxToMdast } from "satteri";
import { siteUrl } from "../site";
import { type BenchmarkProps, defaultBenchmarkLabel } from "./benchmark-props";

const images = import.meta.glob<ImageMetadata>(
  "/src/content/**/*.{avif,jpeg,jpg,png,webp}",
  { import: "default" },
);

const demos = import.meta.glob<string>("/src/content/components/**/*.html", {
  query: "?raw",
  import: "default",
});

function benchmarkSummary({
  label = defaultBenchmarkLabel,
  before,
  after,
  beforeLabel,
  afterLabel,
  note,
}: BenchmarkProps) {
  const details = [...new Set([beforeLabel, afterLabel])].filter(
    (value) => value && !/^(before|after)$/i.test(value),
  );
  const context = [...details, note].filter(Boolean).join(" · ");
  const measurement =
    before || after ? ` ${before || "no data"} → ${after || "no data"}` : "";
  return `**${label}:**${measurement}${context ? ` (${context})` : ""}`;
}

export async function exportMdx({
  body,
  filePath,
}: {
  body: string;
  filePath?: string;
}) {
  const { children } = mdxToMdast(body);
  const imports = new Map<string, string>();
  const sections: string[] = [];
  const slice = (node: (typeof children)[number]) =>
    node.position
      ? body.slice(node.position.start.offset, node.position.end.offset)
      : "";

  for (const node of children) {
    if (node.type === "mdxjsEsm") {
      for (const [, name, path] of node.value.matchAll(
        /^import\s+(\w+)\s+from\s+["'](\.{1,2}\/[^"']+)["'];?\s*$/gm,
      )) {
        imports.set(name, path);
      }
      continue;
    }

    if (node.type !== "mdxJsxFlowElement") {
      sections.push(slice(node));
      continue;
    }

    const attributes = new Map(
      node.attributes.flatMap((attribute) =>
        attribute.type === "mdxJsxAttribute"
          ? [[attribute.name, attribute.value] as const]
          : [],
      ),
    );
    const value = (name: string) => {
      const attribute = attributes.get(name);
      return typeof attribute === "string" ? attribute : undefined;
    };

    const detail = () => node.children.map(slice).join("\n\n");

    switch (node.name) {
      case "ResponsiveImage": {
        const src = attributes.get("src");
        const path =
          src && typeof src === "object"
            ? imports.get(src.value)
            : value("src");
        const load =
          path && filePath
            ? images[
                decodeURI(new URL(path, new URL(filePath, siteUrl)).pathname)
              ]
            : undefined;
        if (!load)
          throw new Error(
            `Cannot export MDX image: ${path ?? "unknown source"}`,
          );
        const image = await load();
        sections.push(
          `![${value("alt") ?? ""}](${new URL(image.src, siteUrl)})`,
        );
        break;
      }
      case "ArticleBenchmark":
        sections.push(
          benchmarkSummary({
            label: value("label"),
            before: value("before"),
            after: value("after"),
            beforeLabel: value("beforeLabel"),
            afterLabel: value("afterLabel"),
            note: value("note"),
          }),
        );
        break;
      case "ArticleComparison":
        sections.push(
          `- **${value("leftTitle") ?? "Before"}:** ${value("left")}\n- **${value("rightTitle") ?? "After"}:** ${value("right")}`,
        );
        break;
      case "ArticleDecision":
        sections.push(`**${value("title")}**`, detail());
        break;
      case "ArticleFigure":
        if (value("caption")) sections.push(`_${value("caption")}_`);
        break;
      case "ArticleSource":
        sections.push(`[${value("title") ?? value("href")}](${value("href")})`);
        break;
      case "ComponentPreview": {
        const code = attributes.get("code");

        const path =
          code && typeof code === "object"
            ? imports.get(code.value)
            : undefined;

        const load =
          path && filePath
            ? demos[
                decodeURI(new URL(path, new URL(filePath, siteUrl)).pathname)
              ]
            : undefined;

        if (!load)
          throw new Error(
            `Cannot export component preview: ${path ?? "unknown source"}`,
          );

        sections.push(`\`\`\`html\n${await load()}\n\`\`\``);
        break;
      }
      default:
        throw new Error(`No Markdown export for MDX component: ${node.name}`);
    }
  }

  return sections.filter(Boolean).join("\n\n").trim();
}
