
# AI agent guidelines for andremarinho.me

André Marinho’s personal website, blog and portfolio.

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
| `tests/` | Vitest tests and their fixtures |
| `scripts/` | Development and build tooling |
| `public/` | Static assets |

**Key files:** `package.json`, `astro.config.mjs`, `src/content.config.ts`,
`vercel.json`, `tsconfig.json`, `biome.json`, `.github/workflows/ci.yml`.

## Development guidelines

- Write the straightforward version first. Add an abstraction when it solves
  a problem in the current change.
- Follow the conventions in the surrounding code. Check for a component you
  can reuse before writing a new one.
- Use strict TypeScript, type-only imports and the `@/` alias.
- Import directly from source files instead of introducing barrel files.
- Use comments to explain decisions the code doesn’t make clear.
- Use Biome for formatting, linting and import organization.
- Keep pages prerendered and minimize client-side JavaScript.
- Make sure scripts initialize and clean up as users navigate with Astro’s
  client router.
- Use semantic HTML, existing design tokens and Tailwind CSS v4.
- Preserve responsive layouts, both color schemes, keyboard accessibility
  and reduced-motion behavior.
- Read [styling conventions](src/styles/README.md) before changing UI or styles.
- [Website brief](.agents/references/andremarinho.me-brief.md): editorial and
  design direction for the site.
- Follow [content conventions](src/content/README.md) when editing MDX.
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

Run pnpm from the repository root. Check `package.json` and the CI workflow
for the current commands and runtime settings.

## Workflow

- For an investigation, review or plan, leave the code as it is. Implement
  changes when the user asks for them.
- Keep the diff proportional to the task.
- Keep the user’s existing changes and staged files intact.
- Ask before expanding scope, adding dependencies or introducing
  architectural changes.
- Run lint, type checks and relevant tests for code changes.
- Run a production build if the change affects it.
- Leave Lighthouse audits to CI unless explicitly requested.
- Use isolated test data for external integrations. Keep test traffic out of
  production analytics.
- Commit, push, publish or deploy only when explicitly requested.
- Follow Conventional Commits and keep PRs focused.
- Run `git diff --check` on the final diff. Report what changed, what you
  checked and any remaining limitations.
