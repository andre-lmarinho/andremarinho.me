import type { SatteriMarkdownProcessorOptions } from "@astrojs/markdown-satteri";
import { siteUrl } from "@/lib/site";

/**
 * Article elements for Markdown posts.
 *
 * Posts are plain Markdown, so decorative elements use container directives
 * instead of MDX components:
 *
 *   :::benchmark{label="Benchmark / LawFlow" before="~4–6" after="1" note="Isolated run"}
 *   :::
 *
 *   :::benchmark{label="Benchmark / Tool" before="6.50 s" after="0.99 s"}
 *   | Check | Before | After |
 *   | ----- | -----: | ----: |
 *   | Lint  | 2.21 s | 0.19 s |
 *   :::
 *
 *   :::decision{title="Memoize the promise, not the resolved value."}
 *   Markdown body.
 *   :::
 *
 *   :::comparison{left-title="Cached value" left="..." right-title="Cached promise" right="..."}
 *   :::
 *
 *   :::figure{label="FIG. 01" meta="LAWFLOW / REQUEST" caption="..." width="full"}
 *   <svg>…</svg>
 *   :::
 *
 *   :::source{title="tRPC — Context" href="https://trpc.io/docs/server/context" meta="trpc.io · docs"}
 *   :::
 *
 * The plugin runs during the build and emits static HTML. No client script is
 * added to the page.
 */

type MdastPlugins = NonNullable<
  SatteriMarkdownProcessorOptions["mdastPlugins"]
>;
type ArticlePlugin = Extract<
  Exclude<MdastPlugins[number], (...args: never[]) => unknown>,
  { name: string }
>;
type DirectiveVisitor = NonNullable<ArticlePlugin["containerDirective"]>;
type DirectiveNode = Parameters<DirectiveVisitor>[0];
type DirectiveContext = Parameters<DirectiveVisitor>[1];
type Attributes = NonNullable<DirectiveNode["attributes"]>;

const escapes = new Map([
  ["&", "&amp;"],
  ["<", "&lt;"],
  [">", "&gt;"],
  ['"', "&quot;"],
  ["'", "&#39;"],
]);

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) => escapes.get(character) ?? character,
  );
}

function read(attributes: Attributes, name: string, fallback = "") {
  const value = attributes[name];
  return typeof value === "string" ? value.trim() : fallback;
}

/**
 * The number of a single display value, such as "5.4 s", "≈760 ms" or
 * "7 writes". Ranges and bounds ("~4–6", "≥90/100", "<16 ms") have no single
 * value to draw, so they get no bar.
 */
function exactNumber(value: string) {
  if (!/^[~≈]?\d[\d.,]*(?:\s*[^\d~≈≥≤<>–—\-/]*)?$/.test(value)) return null;
  const match = value.match(/\d+(?:[.,]\d+)?/);
  return match ? Number.parseFloat(match[0].replace(",", ".")) : null;
}

function bar(value: string, maximum: number) {
  const number = exactNumber(value);
  if (number === null || number <= 0 || maximum <= 0) return "";

  const width = Math.max(6, Math.round((number / maximum) * 100));
  return `<span class="article-bar" aria-hidden="true"><span style="width:${width}%"></span></span>`;
}

function benchmarkColumn(
  tone: "before" | "after",
  value: string,
  label: string,
  maximum: number,
) {
  return `<div class="article-benchmark-column" data-tone="${tone}"><p class="article-benchmark-label">${escapeHtml(label)}</p><p class="article-benchmark-value">${escapeHtml(value)}</p>${bar(value, maximum)}</div>`;
}

function benchmark(attributes: Attributes, hasDetail: boolean) {
  const before = read(attributes, "before");
  const after = read(attributes, "after");
  const comparable =
    exactNumber(before) !== null && exactNumber(after) !== null;
  const maximum = comparable
    ? Math.max(exactNumber(before) ?? 0, exactNumber(after) ?? 0)
    : 0;
  const note = read(attributes, "note");
  const summary = before || after;

  const grid = summary
    ? `<div class="article-benchmark-grid">${benchmarkColumn("before", before, read(attributes, "before-label", "Before"), maximum)}${benchmarkColumn("after", after, read(attributes, "after-label", "After"), maximum)}</div>`
    : "";

  return {
    open: `<aside class="article-card article-benchmark"><p class="article-eyebrow">${escapeHtml(read(attributes, "label", "Benchmark"))}</p>${grid}${hasDetail ? '<div class="article-benchmark-detail">' : ""}`,
    close: `${hasDetail ? "</div>" : ""}${note ? `<p class="article-note">${escapeHtml(note)}</p>` : ""}</aside>`,
  };
}

function comparison(attributes: Attributes) {
  const column = (tone: "before" | "after", title: string, body: string) =>
    `<div class="article-comparison-column" data-tone="${tone}"><p class="article-comparison-label">${escapeHtml(title)}</p><p class="article-comparison-body">${escapeHtml(body)}</p></div>`;

  return `<aside class="article-card article-comparison"><p class="article-eyebrow">${escapeHtml(read(attributes, "label", "Comparison"))}</p><div class="article-comparison-grid">${column("before", read(attributes, "left-title", "Before"), read(attributes, "left"))}${column("after", read(attributes, "right-title", "After"), read(attributes, "right"))}</div></aside>`;
}

function decision(attributes: Attributes) {
  return `<aside class="article-card article-decision"><p class="article-eyebrow">${escapeHtml(read(attributes, "label", "Engineering decision"))}</p><p class="article-decision-title">${escapeHtml(read(attributes, "title"))}</p><div class="article-decision-body">`;
}

function figure(attributes: Attributes) {
  const label = read(attributes, "label", "Figure");
  const meta = read(attributes, "meta");
  const caption = read(attributes, "caption");
  const width =
    read(attributes, "width") === "full" ? ' data-width="full"' : "";

  return {
    open: `<figure class="article-figure"${width}><div class="article-figure-bar"><span>${escapeHtml(label)}</span>${meta ? `<span>${escapeHtml(meta)}</span>` : ""}</div><div class="article-figure-canvas" tabindex="0" role="region" aria-label="${escapeHtml(label)}">`,
    close: `</div>${caption ? `<figcaption class="article-figure-caption"><span>${escapeHtml(caption)}</span><span>${escapeHtml(new URL(siteUrl).host)}</span></figcaption>` : ""}</figure>`,
  };
}

const externalArrow =
  '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false"><path d="M3 9 9 3M4 3h5v5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function source(attributes: Attributes) {
  const href = read(attributes, "href");
  const title = read(attributes, "title", href);
  const meta = read(attributes, "meta");
  const action = read(attributes, "action", "View source");
  const external = /^https?:/i.test(href);
  const target = external ? ' target="_blank" rel="noopener noreferrer"' : "";

  return `<a class="article-card article-source" href="${escapeHtml(href)}"${target}><span class="article-eyebrow"><span aria-hidden="true">↳ </span>Source reference</span><span class="article-source-title">${escapeHtml(title)}</span>${meta ? `<span class="article-source-meta">${escapeHtml(meta)}</span>` : ""}<span class="article-source-action">${escapeHtml(action)}${externalArrow}</span></a>`;
}

function raw(html: string) {
  return { raw: html, mdxExpressions: false };
}

const directivePattern =
  /^:::([\w-]+)(?:\{([^}]*)\})?[ \t]*\r?\n([\s\S]*?)^:::[ \t]*$/gm;
const attributePattern = /([\w-]+)="([^"]*)"/g;

function parseAttributes(source: string) {
  return Object.fromEntries(
    [...source.matchAll(attributePattern)].map((match) => [match[1], match[2]]),
  );
}

const figureBlockPattern = /^:::figure[^\n]*\n[\s\S]*?^:::[ \t]*$/gm;
const svgOpeningTag = /<svg\b[^>]*>/g;

/** Gives an SVG its drawing width, so 1 unit of the viewBox renders as 1 px. */
function sizeSvg(tag: string) {
  if (/\swidth=/.test(tag)) return tag;
  const viewBox = tag.match(/\sviewBox="[\d.]+\s+[\d.]+\s+([\d.]+)/);
  return viewBox ? tag.replace("<svg", `<svg width="${viewBox[1]}"`) : tag;
}

/**
 * Prepares figure markup before Markdown parsing. A blank line ends a Markdown
 * HTML block, so the rest of an SVG would render as a code block; blank lines
 * are removed and each SVG takes its width from its viewBox.
 */
export function prepareFigureMarkup(body: string) {
  return body.replace(figureBlockPattern, (block) =>
    block.replace(/\n[ \t]*(?=\n)/g, "").replace(svgOpeningTag, sizeSvg),
  );
}

/**
 * Rewrites article directives as plain Markdown for the `.md` routes, the RSS
 * feed and `llms-full.txt`. Figures keep their caption and drop the embedded
 * SVG; unknown directives keep their body.
 */
export function exportMarkdown(body: string) {
  return body
    .replace(
      directivePattern,
      (_, name: string, source: string | undefined, content: string) => {
        const attributes = parseAttributes(source ?? "");
        const inner = content.trim();

        switch (name) {
          case "benchmark": {
            const details = [
              ...new Set(
                [attributes["before-label"], attributes["after-label"]].filter(
                  (value) => value && !/^(before|after)$/i.test(value),
                ),
              ),
            ].join(" · ");
            const note = [details, attributes.note].filter(Boolean).join(" · ");
            const measurement =
              attributes.before || attributes.after
                ? ` ${attributes.before || "no data"} → ${attributes.after || "no data"}`
                : "";
            const summary = `**${attributes.label ?? "Benchmark"}:**${measurement}${note ? ` (${note})` : ""}`;
            return [summary, inner].filter(Boolean).join("\n\n");
          }
          case "source":
            return `[${attributes.title ?? attributes.href}](${attributes.href})`;
          case "decision":
            return `**${attributes.title}**${inner ? `\n\n${inner}` : ""}`;
          case "comparison":
            return `- **${attributes["left-title"] ?? "Before"}:** ${attributes.left}\n- **${attributes["right-title"] ?? "After"}:** ${attributes.right}`;
          case "figure":
            return attributes.caption ? `_${attributes.caption}_` : "";
          default:
            return inner;
        }
      },
    )
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function surround(
  context: DirectiveContext,
  node: DirectiveNode,
  open: string,
  close: string,
) {
  context.replaceNode(node, [raw(open), ...node.children, raw(close)]);
}

export const articleElements: ArticlePlugin = {
  name: "article-elements",
  containerDirective(node, context) {
    const attributes = node.attributes ?? {};
    switch (node.name) {
      case "benchmark": {
        const { open, close } = benchmark(attributes, node.children.length > 0);
        return surround(context, node, open, close);
      }
      case "comparison":
        return raw(comparison(attributes));
      case "decision":
        return surround(context, node, decision(attributes), "</div></aside>");
      case "figure": {
        const { open, close } = figure(attributes);
        return surround(context, node, open, close);
      }
      case "source":
        return raw(source(attributes));
      default:
        // Keep the content of an unknown directive instead of dropping it.
        context.replaceNode(node, node.children);
    }
  },
};
