<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/logo/favicon.svg">
  <img src="public/logo/favicon-dark.svg" alt="André Marinho" width="56">
</picture>

# andremarinho.me

The source of [my site](https://andremarinho.me), where I publish project case studies, engineering notes and interface components.

I wrote it from scratch. A portfolio claiming I write software should be software I wrote.

[Projects](https://andremarinho.me/projects) · [Writing](https://andremarinho.me/posts) · [Components](https://andremarinho.me/components) · [About](https://andremarinho.me/about)

## Selected work

**[Turistar](https://andremarinho.me/projects/turistar)**<br>
An open-source trip planner with shared itineraries, maps and budgets.

**[Architecture Planner](https://andremarinho.me/projects/architecture-planner)**<br>
A visual map for planning a system and every change to it.

**[One request instead of one per trip](https://andremarinho.me/posts/dashboard-summaries-instead-of-snapshots)**<br>
Turistar's dashboard downloaded every itinerary just to count its activities.

**[When versions and state disagree](https://andremarinho.me/posts/event-version-and-stale-snapshot)**<br>
A snapshot had the right version number and the wrong itinerary. No transaction had failed.

## How it works

The site is static, built with Astro, TypeScript and Tailwind CSS. I write in MDX, and each post leaves the build in several forms:

```text
src/content/posts/hello-world.mdx
├── /posts/hello-world                   web page
├── /posts/hello-world/index.md          Markdown
├── /posts/hello-world/opengraph-image   social card
├── /rss.xml                             full text in the feed
└── /llms-full.txt                       full text for language models
```

Figures and benchmarks are Astro components, so [the exporter](src/lib/markdown/export-mdx.ts) turns each one into plain Markdown. A component it can't translate fails the build.

Pull requests run lint, type checks, tests, a production build and Lighthouse. The audited pages must score 100 for accessibility, best practices and SEO, and at least 95 for performance.

## Run it locally

You'll need Node.js 24 and pnpm 11.

```bash
pnpm install
pnpm dev
```

The pre-commit hook runs the first two of these checks:

```bash
pnpm lint
pnpm typecheck
pnpm test
```

For the production build, run `pnpm build`, then `pnpm start`. The preview runs on port 3100 and needs trailing slashes, as in `/projects/turistar/`. `pnpm lighthouse` audits the same build.

TypeScript is pinned to a 7.1 development version because type checking `.astro` files with `tsc` is still experimental.

## Find your way around

| Path | What's there |
| --- | --- |
| [`src/content`](src/content) | Posts, projects and components, with a [guide to adding them](src/content/README.md) |
| [`src/pages`](src/pages) | Routes, feeds and Markdown endpoints |
| [`src/components`](src/components) | Shared interface, article and SEO components |
| [`src/lib`](src/lib) | Site configuration, content loading and the Markdown exporter |
| [`src/styles`](src/styles) | Design tokens and [styling conventions](src/styles/README.md) |
| [`tests`](tests) | Tests for the behavior that a build alone would not catch |
| [`AGENTS.md`](AGENTS.md) | Working rules for coding agents |
