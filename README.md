# andremarinho.me

[Live site](https://andremarinho.me)

Personal site, blog and portfolio of André Marinho.

Built with Astro 7, TypeScript and Tailwind CSS 4. Astro content collections
validate Markdown posts and project case studies. Pages use static output.

Selected projects: [Turistar](https://turistar.me/),
[LawFlow](https://www.lawflowhub.com/) and
[create-mvp](https://www.npmjs.com/package/@andre.marinho/create-mvp).

## Getting started

```bash
pnpm install
pnpm dev    # dev server
pnpm build  # generate the Vercel deployment artifact
pnpm start  # static-only preview on :3100
```

For static preview and Lighthouse, use trailing-slash routes, such as
`/projects/turistar/`. Audits block analytics requests.

`pnpm install` also sets up a pre-commit hook (husky) that runs `lint` and `typecheck`.

## Checks

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm lighthouse
```

Type checking uses TypeScript 7.1 beta and `@astrojs/ts-content-mapper` to check
both TypeScript and Astro files. The project pins these versions while the
integration remains experimental. `pnpm typecheck` runs `astro sync` before
`tsc --noEmit --runExternalCode`.

## Adding content

Posts and projects are MDX files in `src/content/`, validated by the schemas in `src/content.config.ts`.

Posts — `src/content/posts/*.mdx`:

| Field         | Type                              | Required |
| ------------- | --------------------------------- | -------- |
| `title`       | string                            | yes      |
| `description` | string                            | yes      |
| `date`        | `YYYY-MM-DD` string or date       | no       |
| `tags`        | string (`"a, b"`) or string array | no       |
| `project`     | string (project slug)             | no       |

Projects — `src/content/projects/<slug>/index.mdx`:

| Field            | Type                                                      | Required |
| ---------------- | --------------------------------------------------------- | -------- |
| `title`          | string                                                    | yes      |
| `summary`        | string (short description for project cards)              | yes      |
| `seoDescription` | string (longer description for metadata and text exports) | yes      |
| `category`       | `case-study` (default) or `developer-tool`                 | no       |
| `date`           | `YYYY-MM-DD` string or date                               | no       |
| `tags`           | string (`"a, b"`) or string array                         | no       |
| `link`           | string                                                    | no       |
| `alt`            | string                                                    | yes      |

Keep each project's Markdown and cover together. Name the image `cover.webp`:

```text
src/content/projects/example/
  index.mdx
  cover.webp
```

The folder name is the project slug. Describe the cover in `index.mdx`:

```yaml
alt: A description of the project cover
```

Every project needs a 16:9 cover with an `alt` value. The site uses the cover
for case study cards and social previews. Run `node scripts/project-covers.mjs`
from the repository root to regenerate the illustrated covers.

For responsive project screenshots, keep the source next to `index.mdx` and
use the shared image component:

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

Tags accept either a comma-separated string (`"postgres, supabase"`) or an array.

The slug array in `src/pages/index.astro` sets the home project order.
The home page omits missing projects. Posts and projects are published even
without a date.

### Components

Add `src/content/components/<slug>/index.mdx` with `title` and `description`
in its frontmatter. Build the demo as an Astro component in the same folder,
styled with Tailwind and the site's color tokens rather than shared classes.
Render it inside `ComponentPreview`, whose `source` names the folder for the
"View source" link and the Markdown export. Show the interesting parts as
short code excerpts in the MDX. The gallery and sitemap pick up the entry
automatically.

### Article elements

Use Markdown for prose and the `Article*` components in `src/components/content/`
for benchmarks, decisions, comparisons, figures, and sources. Astro renders
them at build time without client JavaScript. If you add an article component,
give it a plain Markdown representation in `src/lib/markdown/export-mdx.ts`
for the `.md` exports, RSS, and `llms-full.txt`.

## Structure

- `src/components/` — content, motion, seo and ui components
- `src/layouts/` — page shells and layout components
- `src/lib/` — site config and content helpers
- `src/pages/` — routes: index, about, posts, projects, 404, `sitemap.xml`
- `src/scripts/` — client-side browser script
- `src/styles/` — `global.css` and fonts

## AI and SEO extras

- `/rss.xml` — full-content feed for RSS readers
- `/llms.txt` and `/llms-full.txt` — generated Markdown for AI crawlers (`src/pages/llms.txt.ts`)
- Satori and Sharp render a page-specific `/opengraph-image` route for each page
- `vercel.json` routes serve raw Markdown for posts and projects with canonical `Link` headers
