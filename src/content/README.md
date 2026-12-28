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

Keep the project page and its cover together.

```text
projects/<slug>/
  index.mdx
  Cover.astro
```

| Field            | Required | Value                                            |
| ---------------- | -------- | ------------------------------------------------ |
| `title`          | yes      | Project name                                     |
| `summary`        | yes      | Short description for project cards              |
| `seoDescription` | yes      | Longer description for metadata and text exports |
| `link`           | no       | Public address of the project                    |
| `architecture`   | no       | Link to the project map in Architecture Planner  |
| `date`           | no       | Date used for sorting                            |
| `tags`           | no       | Technologies and topics                          |

Open with what the product does and its main result. Then say what André did
and with whom, and tell the decisions that shaped the product under headings
that name them. Leave out caveats and explanations the reader wouldn't ask for.

### Covers

`Cover.astro` fills the top of the project card. Use a 16:9 image from the
project page with an empty `alt`, since the title sits right below it, and pass
on the `sizes` prop it receives.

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

### Order

`FEATURED_PROJECTS` in [`content.ts`](../lib/content.ts) chooses and orders the
projects on the home page. They also come first at `/projects`, followed by the
rest, newest first. Slugs without a matching project are skipped.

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
