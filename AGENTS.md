
# AI agent guidelines for andremarinho.me

Personal website, blog and portfolio of André Marinho.

**Stack:** Astro, TypeScript, Tailwind CSS v4, MDX, Biome, Vitest, pnpm, Vercel.

## Project structure

| Directory | Purpose |
| --- | --- |
| `src/pages/` | Routes and endpoints |
| `src/layouts/` | Page and content layouts |
| `src/components/` | Astro components |
| `src/content/` | Posts, projects and component documentation |
| `src/lib/` | Site configuration, content helpers and utilities |
| `src/styles/` | Theme tokens, shared styles and typography |
| `scripts/` | Development and build tooling |
| `public/` | Static assets |
| `docs/` | Engineering and agent documentation |

**Key files:** `package.json`, `astro.config.mjs`, `src/content.config.ts`,
`vercel.json`, `tsconfig.json`, `biome.json`, `.github/workflows/ci.yml`.

## Development guidelines

- Prefer simple, explicit implementations over premature abstractions.
- Follow existing conventions and reuse components before creating alternatives.
- Use strict TypeScript, type-only imports and the `@/` alias.
- Import directly from source files instead of introducing barrel files.
- Write comments that explain why, not what.
- Use Biome for formatting, linting and import organization.
- Keep pages prerendered and minimize client-side JavaScript.
- Account for initialization and cleanup across Astro client navigation.
- Use semantic HTML, existing design tokens and Tailwind CSS v4.
- Preserve responsive layouts, both color schemes, keyboard accessibility
  and reduced-motion behavior.
- Read [styling conventions](src/styles/README.md) before changing UI or styles.
- Follow [content conventions](README.md#adding-content) when editing MDX.
- Keep routes, metadata, content exports and internal links consistent.
- Keep secrets out of source code, browser bundles and logs.

## Commands

```bash
pnpm dev         # Development server
pnpm build       # Production build
pnpm start       # Static preview
pnpm lint        # Lint and formatting checks
pnpm lint:fix    # Apply Biome fixes
pnpm typecheck   # Type checking
pnpm test        # Run tests
pnpm test:watch  # Watch mode
```

Use pnpm from the repository root. Consult `package.json` and the CI
workflow for current command and runtime configuration.

## Workflow

- Investigation, review and planning do not authorize implementation.
  Direct implementation requests authorize the requested work.
- Keep changes focused and proportionate to the task.
- Preserve existing changes and the user's staging arrangement.
- Ask before expanding scope, adding dependencies or introducing
  architectural changes.
- Run lint, type checks and relevant tests for code changes.
- Run a production build when affected by the changes.
- Leave Lighthouse audits to CI unless explicitly requested.
- Use isolated test data for external integrations; never generate
  synthetic production analytics traffic.
- Commit, push, publish or deploy only when explicitly requested.
- Follow Conventional Commits and keep PRs focused.
- Review the final diff with `git diff --check` and report changes,
  checks performed and remaining limitations.
