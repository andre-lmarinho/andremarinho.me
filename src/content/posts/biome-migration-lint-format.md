---
title: "Migrating from ESLint and Prettier to Biome: Performance and Rule Coverage"
description: A Next.js migration from ESLint and Prettier to Biome, comparing lint and format performance, rule coverage, CI enforcement, and accessibility testing.
date: 2026-11-10
tags: Biome, ESLint, Prettier, Next.js, CI, Developer Tooling
project: turistar
---

Is Biome a suitable replacement for ESLint and Prettier in a Next.js application? The answer depends on more than execution speed.

When I replaced ESLint and Prettier with Biome in [Turistar](/projects/turistar), local checks became significantly faster. In a later comparison, lint time went from 2.21 seconds to 0.19 seconds, while the combined quality gate went from 6.50 seconds to 0.99 seconds.

However, the [migration pull request](https://github.com/andre-lmarinho/turistar/pull/368) also changed which files CI inspected, introduced different formatting conventions, and removed automated accessibility tests. A follow-up had to address hundreds of diagnostics before the new checks could be applied across the project.

The migration demonstrated a performance benefit, but the timing comparison alone could not establish equivalent quality coverage.

Before comparing speed, establish what the existing checks protect.

## ESLint and Prettier vs. Biome: compare what the tools check

Turistar is a Next.js application using TypeScript and React.

Before the migration, ESLint used the Next.js recommended and Core Web Vitals rules, a TypeScript parser, and React and React Hooks plugins. Prettier handled formatting, including a Tailwind plugin configured for `cva` calls.

The migration introduced Biome 2.3.10.

| Responsibility                    | Before                            | After the migration                        |
| --------------------------------- | --------------------------------- | ------------------------------------------ |
| JavaScript and TypeScript linting | ESLint                            | Biome                                      |
| React and Next.js rules           | ESLint configurations and plugins | Biome recommended rules and domains        |
| Code formatting                   | Prettier                          | Biome                                      |
| Tailwind class formatting         | Prettier Tailwind plugin          | No equivalent configured in this migration |
| TypeScript checking               | TypeScript compiler               | TypeScript compiler                        |
| Rendered accessibility assertions | jest-axe                          | Removed                                    |
| CI lint scope                     | Repository-wide                   | Changed files                              |

This comparison describes the historical Turistar configuration. It is not a complete inventory of the capabilities available in either tool today.

Replacing ESLint and Prettier does not require removing TypeScript checking or accessibility tests. Those were separate responsibilities, even when the associated dependencies appeared in the same migration.

The new package scripts were:

```json
{
  "format": "biome format --write .",
  "lint": "biome check .",
  "typecheck": "tsc --noEmit"
}
```

The [Biome configuration](https://github.com/andre-lmarinho/turistar/blob/6e023dddd0d0b175dd8136ad4609e52451738102/biome.json) enabled recommended rules and the React and Next.js domains.

The `biome check` command consolidated several code-quality checks, but it did not replace the TypeScript compiler. Typechecking remained a separate step.

## Preserve ESLint rules that enforce application architecture

Lint rules can protect more than code style.

The Turistar configuration enforces architectural boundaries between application modules. For example:

- Code under `src/shared` cannot import from `@/features/**` or `@/app/**`.
- Code under `src/features` cannot import from `@/app/**`.

The migration configured Biome's `noRestrictedImports` rule with directory-specific overrides.

This excerpt shows one of the restricted-import patterns from the historical configuration:

```json
{
  "noRestrictedImports": {
    "level": "error",
    "options": {
      "patterns": [
        {
          "group": ["@/features/**"],
          "message": "Shared should not import from features to avoid circular dependencies."
        }
      ]
    }
  }
}
```

The rule appears inside an override that restricts its scope to files under `src/shared`. The example omits the other restrictions.

The configuration matters as much as the rule name. Two linters can offer similarly named rules while interpreting patterns, file scopes, or exceptions differently.

Biome's [migration documentation](https://biomejs.dev/installation/migrate-from-other-tools/) explains that translated or inspired rules may not behave exactly like their ESLint counterparts.

For architecture rules, I would test representative imports that should be accepted or rejected.

| Importing file                 | Imported module   | Expected result               |
| ------------------------------ | ----------------- | ----------------------------- |
| `src/shared/example.ts`        | `@/features/auth` | Rejected                      |
| `src/shared/example.ts`        | `@/app/settings`  | Rejected                      |
| `src/features/auth/example.ts` | `@/app/settings`  | Rejected                      |
| `src/features/auth/example.ts` | `@/shared/utils`  | Allowed by these restrictions |

These are illustrative rule-validation scenarios derived from the configuration. I did not preserve a side-by-side rule parity test for the original migration.

The objective is not necessarily to reproduce every ESLint rule. It is to make any change in enforcement intentional.

## Review formatting differences separately

The previous Prettier configuration used single quotes, a print width of 100, and the Tailwind formatting plugin.

The new Biome configuration used double quotes, a line width of 110, and no equivalent Tailwind class-sorting configuration.

It also enabled CSS parsing support for Tailwind directives and CSS modules.

| Formatting behavior    | Prettier configuration      | Biome configuration      |
| ---------------------- | --------------------------- | ------------------------ |
| JavaScript quote style | Single                      | Double                   |
| Line width             | 100                         | 110                      |
| Tailwind class sorting | Configured through a plugin | No equivalent configured |

These are choices made in the historical migration, not limitations of Biome as a whole.

A formatter change can produce a large diff without changing application behavior. Removing a plugin can also eliminate a transformation that the project previously relied on.

I would separate mechanical formatting changes from application logic and compare representative output for TypeScript, JSX, CSS, and Tailwind class expressions.

Configuration migration commands can provide a useful starting point, but their output is not proof of equivalent formatting or lint behavior.

## Changed-files linting can hide existing violations

Before the switch, CI ran the lint script across the repository.

The migration changed CI to obtain changed paths from Git and run Biome against those files:

```sh
git diff --name-only --diff-filter=ACMRT -z "$base" "$head" |
  xargs -0 -r npx biome check
```

The workflow selected the base and head SHAs from the pull request or push event. If either SHA was missing, it fell back to `biome check .`.

The command used NUL-delimited paths to handle filenames containing spaces. It also excluded deleted files because they were no longer available to check.

The limitation was coverage.

A successful changed-files check did not establish that the rest of the repository passed Biome's rules.

The follow-up [cleanup pull request](https://github.com/andre-lmarinho/turistar/pull/377) addressed 578 errors and 65 warnings.

Changing the linter and narrowing the CI scope at the same time made it easier for existing diagnostics to remain outside the merge gate.

For another migration, I would establish a repository-wide baseline before relying on the new tool to block merges:

```sh
biome check .
```

Once the baseline is understood, changed-file checks can be evaluated as a separate optimization.

They can be useful for incremental adoption, but the project needs an explicit policy for existing violations. Otherwise, files outside the current diff remain unchecked by that gate until a later change includes them.

The pre-commit workflow changed too. Previously, `lint-staged` ran Prettier and ESLint fixes on staged JavaScript and TypeScript files. After the migration, it ran `biome check --write` on those files and formatted staged JSON.

The Biome command also treated warnings as errors unless `SKIP_WARNINGS` was enabled.

Warning policies, ignored files, and check scope are part of the enforcement contract, independent of the linter's available rules.

## Static accessibility rules do not replace rendered accessibility tests

The migration removed `jest-axe`, its matcher setup, and several accessibility test files.

Those tests were not ESLint or Prettier. Their removal was a loss of automated accessibility assertions, not a requirement of switching to Biome.

Static accessibility rules and rendered accessibility tests operate at different boundaries.

| Check                        | What it evaluates                                          |
| ---------------------------- | ---------------------------------------------------------- |
| Static accessibility linting | Detectable accessibility issues in source code             |
| jest-axe                     | Automated accessibility assertions against rendered markup |
| Manual keyboard testing      | Actual focus management and keyboard interaction           |
| Assistive technology testing | Behavior experienced through tools such as screen readers  |

No individual check establishes complete accessibility.

A static linter cannot establish that it provides equivalent coverage to accessibility tests against rendered components. Conversely, keeping `jest-axe` does not prove that an interface is fully accessible.

For a tooling migration, I would inventory checks by purpose before removing dependencies. Typechecking, accessibility assertions, integration tests, and build verification should remain independent decisions.

Removing accessibility tests in the same pull request as the linter migration made that distinction easier to miss.

## Biome vs. ESLint and Prettier: benchmark results

On August 11, 2026, I compared the configurations using worktrees from before and after the migration against the same code.

I ran five iterations, cleared caches between rounds, and recorded the best time for each operation.

:::benchmark{label="Benchmark / Turistar" before="6.50 s" after="0.99 s" before-label="ESLint + Prettier" after-label="Biome" note="Combined lint and format gate · best of five runs · August 11, 2026 · file scopes close but not identical · 416–425 files"}

| Check        | Before |  After | Speedup |
| ------------ | -----: | -----: | ------: |
| Lint         | 2.21 s | 0.19 s |   11.4× |
| Format check | 4.28 s | 0.16 s |   27.0× |

:::

The combined gate was 6.6 times faster. The file scopes were close but not identical.

| Tool     | Files checked |
| -------- | ------------: |
| ESLint   |           416 |
| Prettier |           425 |
| Biome    |           421 |

The project contained approximately 421 TypeScript and TSX files.

The timing comparison establishes that the configured Biome commands ran faster in the tested environment. It does not establish that the tools performed identical work.

The best of five runs is not a median. Differences in rule coverage, configuration, and file scope also limit the comparison.

The combined gate is its own measurement. Its timing should not be reconstructed by adding the individual lint and format results.

A separate CI optimization reduced execution time from 104 to 79 seconds by parallelizing jobs. That result should not be attributed to the linter migration.

Local command execution time, editor responsiveness, total CI duration, and developer time saved across a team are different measurements.

## A practical checklist for migrating to Biome

Based on this migration, I would evaluate a replacement for ESLint and Prettier in the following order.

### 1. Inventory existing checks

Identify enabled lint rules, plugins, formatting conventions, ignored files, warning policies, editor integration, and CI scope.

Record what each check is intended to protect rather than relying only on the dependency list.

### 2. Establish a repository-wide baseline

Run the candidate configuration across the complete repository.

Review diagnostics before making the new tool a merge gate. Test important architectural and framework-specific restrictions with representative code.

Decide which existing rules to preserve, replace, or remove.

### 3. Separate mechanical formatting changes

Compare representative files, including transformations previously handled by formatter plugins.

Keep mechanical formatting changes separate from application logic where practical.

### 4. Preserve independent quality checks

Continue running TypeScript checking, tests, accessibility assertions, and build verification unless there is a separate decision to change them.

Verify replacement coverage before removing an existing check.

### 5. Measure equivalent workflows

Compare similar file scopes, document rule differences, and record the cache conditions and measurement statistic.

Evaluate local execution and CI duration separately.

A faster command is useful only in the context of what the command actually checks.

## Is migrating to Biome worth it?

For Turistar, Biome reduced the time required to run local lint and formatting checks and consolidated parts of the development tooling.

The migration also demonstrated that tool replacement involves several independent decisions: lint rule coverage, formatting behavior, CI enforcement, and the preservation of existing tests.

I would consider Biome for another React or Next.js project, but I would establish the expected quality coverage before comparing performance.

The useful outcome is not simply a faster quality gate. It is a faster gate that preserves the guarantees the project still needs.

## References

- [Biome — Migrate from other tools](https://biomejs.dev/installation/migrate-from-other-tools/)
- [Biome — Configuration reference](https://biomejs.dev/reference/configuration/)
- [Biome — CLI reference](https://biomejs.dev/reference/cli/)
- [Turistar — Original migration PR](https://github.com/andre-lmarinho/turistar/pull/368)
- [Turistar — Follow-up cleanup PR](https://github.com/andre-lmarinho/turistar/pull/377)
