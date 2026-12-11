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

Posts and projects are Markdown files in `src/content/`, validated by the schemas in `src/content.config.ts`.

Posts — `src/content/posts/*.md`:

| Field         | Type                              | Required |
| ------------- | --------------------------------- | -------- |
| `title`       | string                            | yes      |
| `description` | string                            | yes      |
| `date`        | `YYYY-MM-DD` string or date       | no       |
| `tags`        | string (`"a, b"`) or string array | no       |
| `project`     | string (project slug)             | no       |

Projects — `src/content/projects/<slug>/index.md`:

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
| `demo`           | object with `alt` and `caption` for the project figure   | no       |

Keep each project's Markdown and cover together. Name the image `cover.webp`:

```text
src/content/projects/example/
  index.md
  cover.webp
  demo.webp     # when index.md declares demo
```

The folder name is the project slug. Describe the cover in `index.md`:

```yaml
alt: A description of the project cover
```

Every project needs a 16:9 cover with an `alt` value. The site uses the cover
for case study cards and social previews. Run `node scripts/project-covers.mjs`
from the repository root to regenerate the illustrated covers.

Use `demo.webp` for a separate project-page figure, such as a product screen
or a close-up of one workflow. Set `demo.alt` and `demo.caption` in `index.md`.

Tags accept either a comma-separated string (`"postgres, supabase"`) or an array.

The slug array in `src/pages/index.astro` sets the home project order.
Production omits missing or unpublished projects.

### Article elements

Posts stay plain Markdown. Decorative blocks (benchmark, decision, comparison,
figure, source) use `:::` container directives, rendered at build time by
`src/lib/markdown/article-elements.ts`, which lists each directive and its
attributes. They add no client JavaScript.

## Structure

- `src/components/` — content, layout, motion, seo and ui components
- `src/layouts/` — `Base.astro` page shell
- `src/lib/` — site config, content helpers, metadata, OpenGraph and SEO utilities
- `src/pages/` — routes: index, about, posts, projects, 404, `sitemap.xml`
- `src/scripts/` — client-side browser script
- `src/styles/` — `global.css` and fonts

## AI and SEO extras

- `/rss.xml` — full-content feed for RSS readers
- `/llms.txt` and `/llms-full.txt` — generated Markdown for AI crawlers (`src/pages/llms.txt.ts`)
- Satori and Sharp render a page-specific `/opengraph-image` route for each page
- `vercel.json` routes serve raw Markdown for posts and projects with canonical `Link` headers
