# Adding content

Posts, projects and components are MDX files. The schemas in
[`src/content.config.ts`](../content.config.ts) validate their frontmatter.

In every collection, `date` is an optional `YYYY-MM-DD` value and `tags` is an
optional list, written as an array or a comma-separated string
(`"postgres, supabase"`). Entries are published even without a date.

Use a different slug for every post and project. The slug comes from the file
name for posts and from the folder name for projects and components.

## Posts

Add `posts/<slug>.mdx`.

| Field         | Required | Value                                         |
| ------------- | -------- | --------------------------------------------- |
| `title`       | yes      | Post title                                    |
| `description` | yes      | Text for metadata and exports                 |
| `project`     | no       | Slug of the project page that links this post |
| `date`        | no       | Publication date                              |
| `tags`        | no       | Topics                                        |

## Projects

Keep the case study and its cover together:

```text
projects/<slug>/
  index.mdx
  cover.webp
```

| Field            | Required | Value                                            |
| ---------------- | -------- | ------------------------------------------------ |
| `title`          | yes      | Project name                                     |
| `summary`        | yes      | Short description for project cards              |
| `seoDescription` | yes      | Longer description for metadata and text exports |
| `alt`            | yes      | Description of the cover                         |
| `category`       | no       | `case-study` (default) or `developer-tool`       |
| `link`           | no       | Public address of the project                    |
| `date`           | no       | Date used for sorting                            |
| `tags`           | no       | Technologies and topics                          |

Every project needs `Context`, `Key features` and `Decisions` sections.
The tests check for them.

### Covers

Covers are 16:9 and appear on case study cards and in social previews. To
regenerate the illustrated ones, run this from the repository root:

```bash
node scripts/project-covers.mjs
```

A project can also have an illustrated `Cover.astro` next to its case study.
Project cards show it instead of `cover.webp`, which still serves social
previews and metadata, so keep both. Draw it with the theme tokens, make it
complete at rest, and play it when its `.content-row` is hovered, focused by
keyboard or marked `data-in-view` (set on touch screens as the card crosses
the middle of the viewport). Avoid SVG ids and prefix any `@property`, since
both are global to the page.

### Screenshots

Keep the source image next to `index.mdx` and use the shared image component:

```mdx
import ResponsiveImage from "@/components/ui/ResponsiveImage.astro";
import demo from "./demo.webp";

<ResponsiveImage
  src={demo}
  alt="A description of the screen"
  sizes="(min-width: 64rem) 704px, (min-width: 48rem) 720px, calc(100vw - 48px)"
/>

_What this screen shows._
```

### Home page order

The `FEATURED` and `FEATURED_TOOLS` arrays in
[`src/pages/index.astro`](../pages/index.astro) choose and order the projects
on the home page. Slugs without a matching project are skipped.

## Components

Add `components/<slug>/index.mdx` with a `title` and `description`. The gallery
and sitemap pick it up automatically.

Build the demo as an Astro component in the same folder, styled with Tailwind
and the site's color tokens rather than shared classes. Render it inside
`ComponentPreview`. Its `source` prop is the folder's path from the repository
root, used by the "View source" link and the Markdown export.

Show the interesting parts as short code excerpts in the MDX.

## Article elements

Use Markdown for prose and the `Article*` components in
[`src/components/content`](../components/content) for benchmarks, decisions,
comparisons, figures and sources. They render at build time without client
JavaScript.

When you add an article component, give it a plain Markdown version in
[`src/lib/markdown/export-mdx.ts`](../lib/markdown/export-mdx.ts). The `.md`
pages, the RSS feed and `llms-full.txt` depend on it.
