---
title: "Generating Type-Safe SVG Sprites in React and Validating Them in CI"
description: Generate SVG symbols and TypeScript icon names from one catalog, validate generated artifacts, and detect code generation drift with automated tests and GitHub Actions.
date: 2026-11-16
tags: SVG, TypeScript, React, Code Generation, CI
project: typed-svg-sprite
---

TypeScript can verify that `<Icon name="calendar" />` uses an allowed icon name. It cannot, by itself, verify that the SVG sprite served to the browser contains a corresponding `<symbol id="calendar">`.

If the TypeScript definitions and SVG sprite are maintained separately, the component can pass typechecking while referencing a symbol that does not exist.

I built [typed-svg-sprite](/projects/typed-svg-sprite) to address this consistency problem. The project generates an SVG sprite and its TypeScript icon definitions from one catalog, validates the input, and checks the generated artifacts through automated tests and CI.

The objective is to keep the compile-time contract consistent with the runtime asset.

## Generate SVG symbols and TypeScript types from one catalog

The source of truth is a TypeScript array of Lucide icon IDs.

An illustrative catalog looks like this:

```ts
export const lucideIcons = ["calendar", "map"] as const;
```

The generator reads the catalog and produces two artifacts:

| Generated file            | Responsibility                                              |
| ------------------------- | ----------------------------------------------------------- |
| `public/icons/sprite.svg` | Contains the SVG symbol definitions used by the browser     |
| `src/icon/icon-names.ts`  | Exports the available icon names and their TypeScript union |

The generation pipeline follows this structure:

:::figure{label="FIG. 01" meta="TYPED-SVG-SPRITE / PIPELINE" caption="The catalog and Lucide files pass one validation step. Both generated outputs come from the same sorted collection."}
<svg viewBox="0 0 360 290" role="img" aria-labelledby="fig-generation-pipeline">
  <title id="fig-generation-pipeline">The icon catalog and Lucide SVG files pass through validation and sorting, producing one validated icon collection. That collection feeds two outputs: the SVG sprite and the TypeScript icon names.</title>
  <defs>
    <marker id="fig-pipeline-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0 L8 4 L0 8" fill="none" stroke-width="1.5" class="stroke-faint"/>
    </marker>
  </defs>
  <g class="font-body" text-anchor="middle">
    <rect x="100" y="28" width="160" height="32" rx="4" class="fill-surface-2 stroke-border"/>
    <text x="180" y="48" font-size="10" class="fill-foreground">Icon catalog + SVG files</text>
    <path d="M180 60 V92" fill="none" marker-end="url(#fig-pipeline-arrow)" class="stroke-faint"/>
    <rect x="100" y="92" width="160" height="32" rx="4" class="fill-surface-2 stroke-border"/>
    <text x="180" y="112" font-size="10" class="fill-foreground">Validate and sort</text>
    <path d="M180 124 V156" fill="none" marker-end="url(#fig-pipeline-arrow)" class="stroke-faint"/>
    <rect x="100" y="156" width="160" height="32" rx="4" class="fill-accent/7 stroke-accent"/>
    <text x="180" y="176" font-size="10" class="fill-accent">Validated icons</text>
    <path d="M180 188 V204 H96 V216" fill="none" marker-end="url(#fig-pipeline-arrow)" class="stroke-faint"/>
    <path d="M180 204 H264 V216" fill="none" marker-end="url(#fig-pipeline-arrow)" class="stroke-faint"/>
    <rect x="16" y="216" width="160" height="36" rx="4" class="fill-surface-2 stroke-border"/>
    <text x="96" y="232" font-size="9.5" class="fill-foreground">SVG sprite</text>
    <text x="96" y="245" font-size="8.5" class="font-mono fill-muted">public/icons/sprite.svg</text>
    <rect x="184" y="216" width="160" height="36" rx="4" class="fill-surface-2 stroke-border"/>
    <text x="264" y="232" font-size="9.5" class="fill-foreground">Type names</text>
    <text x="264" y="245" font-size="8.5" class="font-mono fill-muted">src/icon/icon-names.ts</text>
    <text x="180" y="278" font-size="9" class="fill-muted">Both outputs come from the same sorted collection.</text>
  </g>
</svg>
:::

The generated TypeScript file uses the standard literal-array pattern:

```ts
export const iconNames = ["calendar", "map"] as const;

export type IconName = (typeof iconNames)[number];
```

The resulting `IconName` type is equivalent to a union of the generated string literals.

There is no separate handwritten union to maintain when an icon is added or removed.

## Reference the generated sprite from a React component

The [Icon component](https://github.com/andre-lmarinho/typed-svg-sprite/blob/88dab66d56c6b59de2f39753bc0316f39b596b50/src/icon/Icon.tsx) imports the generated `IconName` type and uses it to constrain the `name` prop.

The relevant type declaration is:

```tsx
type IconProps = React.SVGProps<SVGSVGElement> & {
  name: IconName;
  size?: number | string;
};
```

The component references the external SVG sprite through a `<use>` element:

```tsx
const SPRITE_URL = `${import.meta.env.BASE_URL}icons/sprite.svg`;

// Inside the Icon component:
<use href={`${SPRITE_URL}#${name}`} />;
```

The Vite base URL matters when the application is deployed under a subdirectory. A hardcoded root-relative sprite path could reference the wrong location.

The generated type provides autocomplete and compile-time validation:

```tsx
<Icon name="calendar" />
<Icon name="map" />
```

Assuming the illustrative catalog above, an unsupported icon name produces a TypeScript error.

However, the type system does not inspect the external SVG file. The relationship between the allowed names and the available symbols must be established at another boundary.

## Validate generator inputs before writing artifacts

The [generator](https://github.com/andre-lmarinho/typed-svg-sprite/blob/88dab66d56c6b59de2f39753bc0316f39b596b50/scripts/build-icons.mjs) reads the TypeScript catalog as text rather than compiling or executing it.

It removes comments, locates the expected exported array, and validates the icon IDs.

The parser supports plain string literals. It rejects an empty catalog, duplicate names, unsupported expressions, and names that do not match the lowercase kebab-case format.

For every accepted ID, the generator reads the corresponding SVG file from `lucide-static`.

It checks for a complete, nonempty outer SVG wrapper and extracts the inner markup.

Missing files and invalid wrappers are collected into an error before either generated artifact is written.

This prevents a validation failure from publishing an incomplete icon collection.

There are deliberate limits to this approach:

- The catalog parser is not a general-purpose TypeScript parser.
- Computed arrays, imported lists, and arbitrary expressions are outside its supported input format.
- SVG wrapper checks do not constitute complete XML validation or sanitization of arbitrary SVG content.

The generator works with a controlled catalog and SVG files supplied by an installed dependency.

## Make code generation deterministic

Generated files are easier to verify when the same inputs produce the same output.

The generator sorts the validated icons by ID before rendering the sprite and TypeScript definitions.

This prevents changes in catalog ordering from producing unnecessary differences in the generated files.

The two renderers then consume the same sorted collection:

```text
Validated icons
  → renderSprite(icons)
  → renderTypes(icons)
```

The generated content does not include timestamps or other values that change on every execution.

The dependency lockfile and `npm ci` also constrain the SVG source files used during CI.

Determinism does not mean generated artifacts should never change. Adding an icon or upgrading the source dependency can legitimately change the output.

The objective is to make those changes visible and reviewable rather than introduce unrelated differences between builds.

## Test the consistency of generated artifacts

The project's [generator tests](https://github.com/andre-lmarinho/typed-svg-sprite/blob/88dab66d56c6b59de2f39753bc0316f39b596b50/scripts/build-icons.test.mjs) cover parsing, SVG extraction, ordering, rendering, and file generation.

They also validate the relationship between the catalog and the committed artifacts.

### Check that the catalog, types, and SVG symbols agree

One test reads the source catalog, generated TypeScript file, and SVG sprite.

It extracts their icon IDs and checks that they match:

```ts
expect(generatedIds).toEqual(sourceIds);
expect(symbolIds).toEqual(sourceIds);
expect(new Set(symbolIds).size).toBe(symbolIds.length);
```

This verifies that the checked-in artifacts contain the expected icon names and that the sprite does not contain duplicate symbol IDs.

It addresses a consistency problem that TypeScript checking alone cannot detect.

### Compare fresh generation with committed output

Matching icon names is not sufficient to establish that the generated files are current.

An SVG drawing could change in the installed dependency without changing its ID. A generator change could also alter symbol attributes or other output content.

Another test runs the generator against the real catalog and installed Lucide package, writing the results into a temporary directory.

It then compares the complete generated contents with the committed artifacts:

```ts
expect(freshSprite).toBe(checkedInSprite);
expect(freshTypes).toBe(checkedInTypes);
```

This catches differences beyond the icon names themselves.

The temporary output paths also allow the test to verify generation without modifying the repository's committed files.

### Preserve existing artifacts when validation fails

The generator tests include a scenario in which one selected icon is missing.

The test supplies existing output files, runs the generator, and checks that both files retain their original contents after the validation failure.

The generator validates its inputs before starting output writes.

This is not a transactional filesystem guarantee. The two output files are written separately, so a failure during the write phase could still leave them inconsistent.

The tests protect the validation boundary, while regeneration and artifact checks address consistency across builds.

## Detect generated file drift in GitHub Actions

The project runs icon generation before TypeScript checking and the Vite production build:

```json
{
  "build:icons": "node scripts/build-icons.mjs",
  "build": "npm run build:icons && tsc --noEmit && vite build"
}
```

Regenerating artifacts before typechecking ensures that the compiler checks the newly generated definitions.

However, regeneration alone can hide stale committed files. A build may succeed because it corrected those files locally, even though the changes were never committed.

The [GitHub Actions workflow](https://github.com/andre-lmarinho/typed-svg-sprite/blob/88dab66d56c6b59de2f39753bc0316f39b596b50/.github/workflows/ci.yml) performs these steps:

1. Install dependencies with `npm ci`.
2. Run the tests with coverage.
3. Generate icons and build the application.
4. Check that the generated artifacts are tracked and unchanged.

The final check uses two Git commands:

```sh
git ls-files --error-unmatch public/icons/sprite.svg src/icon/icon-names.ts
git diff --exit-code -- public/icons/sprite.svg src/icon/icon-names.ts
```

The first command verifies that both expected artifact paths are tracked.

This matters because `git diff` does not report ordinary untracked files as differences.

The second command compares the regenerated files with the Git index. In the clean CI checkout, this detects differences from the committed artifacts.

If generation modifies either tracked file, the command returns a nonzero exit status and fails the workflow.

The tests run before the build, so an inconsistent checked-in artifact can also fail earlier.

These checks detect drift. They do not automatically modify the contributor's branch or commit regenerated files.

The developer must run the generator, review the output, and include the expected changes in the pull request.

## Why validate generated files at several boundaries?

The project uses complementary checks rather than relying on a single successful build.

:::figure{label="FIG. 02" meta="TYPED-SVG-SPRITE / CHECKS" caption="Each layer guarantees one thing within its scope. None of them covers the whole chain alone."}
<svg viewBox="0 0 360 300" role="img" aria-labelledby="fig-validation-layers">
  <title id="fig-validation-layers">Five validation layers from top to bottom: TypeScript checks icon names at call sites, generator validation checks inputs, the identifier consistency test checks catalog, names and symbol IDs, the fresh-generation test compares output with committed artifacts, and CI Git checks confirm tracked artifacts stay unchanged.</title>
  <g class="font-body">
    <text x="16" y="24" font-size="9.5" class="fill-muted">Each layer covers one failure mode</text>
    <g class="fill-surface-2 stroke-border">
      <rect x="16" y="36" width="328" height="44" rx="4"/>
      <rect x="16" y="88" width="328" height="44" rx="4"/>
      <rect x="16" y="140" width="328" height="44" rx="4"/>
      <rect x="16" y="192" width="328" height="44" rx="4"/>
      <rect x="16" y="244" width="328" height="44" rx="4" class="stroke-accent"/>
    </g>
    <g font-size="10">
      <text x="30" y="54" class="fill-foreground">TypeScript</text>
      <text x="30" y="106" class="fill-foreground">Generator validation</text>
      <text x="30" y="158" class="fill-foreground">Identifier consistency test</text>
      <text x="30" y="210" class="fill-foreground">Fresh-generation test</text>
      <text x="30" y="262" class="fill-accent">CI Git checks</text>
    </g>
    <g font-size="9" class="fill-muted">
      <text x="30" y="70">Component calls use allowed icon names</text>
      <text x="30" y="122">Selected inputs meet the supported format</text>
      <text x="30" y="174">Catalog, generated names and symbol IDs agree</text>
      <text x="30" y="226">Committed artifacts match current generator output</text>
      <text x="30" y="278">Tracked files stay unchanged by regeneration</text>
    </g>
  </g>
</svg>
:::

None of them independently proves that every SVG symbol renders correctly in every browser or that the production server delivers the same artifact.

Those require validation at the browser and deployment boundaries.

Performance is also a separate concern. A consistent SVG sprite is not necessarily the smallest or fastest way to deliver icons.

In [SVG Sprites vs. Inline SVG in React: Performance Benchmarks](/posts/svg-sprite-bundle-and-loading-benchmarks), I compare external sprites, inline React components, and runtime SVG injection across 375 measured browser navigations.

The code generation pipeline establishes consistency between the icon catalog, generated types, and runtime asset. The performance benchmark evaluates whether that delivery strategy fits a particular workload.

The same consistency pattern can apply to other generated artifacts: API clients, schema-derived types, static registries, and configuration files.

When compile-time definitions describe a separate runtime artifact, typechecking is only one part of the contract. Deterministic generation, artifact comparison, and CI checks help establish that both representations still agree.

## References

- [typed-svg-sprite — Source repository](https://github.com/andre-lmarinho/typed-svg-sprite)
- [TypeScript — Indexed Access Types](https://www.typescriptlang.org/docs/handbook/2/indexed-access-types.html)
- [MDN — SVG symbol element](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/symbol)
- [MDN — SVG use element](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/use)
- [Git — git diff](https://git-scm.com/docs/git-diff)
- [Git — git ls-files](https://git-scm.com/docs/git-ls-files)
