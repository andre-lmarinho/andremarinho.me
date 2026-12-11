---
title: "SVG Sprites vs. Inline SVG in React: Performance Benchmarks"
description: A reproducible comparison of inline React icons, external SVG sprites, and runtime SVG injection across 375 browser navigations, measuring bundle size, network payload, LCP, and icon readiness.
date: 2026-10-27
tags: SVG, React, Performance, Playwright, Benchmarking
project: typed-svg-sprite
---

Do SVG sprites improve React application performance? They can reduce JavaScript bundle size and allow icon definitions to be reused across pages. However, a smaller JavaScript bundle does not necessarily mean a smaller download or earlier icon rendering.

In a controlled benchmark, a shared SVG sprite reduced gzip JavaScript by 6.45%, while increasing the first page's total compressed payload by 1.73%. The page's text painted earlier, but its icons resolved later.

I built [typed-svg-sprite](/projects/typed-svg-sprite) to generate an SVG sprite and TypeScript icon names from a single validated catalog. Type safety solves a development problem. Whether the delivery strategy improves runtime performance requires a separate measurement.

To investigate that question, I ran two reproducible benchmarks:

- A synthetic React dashboard comparing inline icons with scoped and full-catalog SVG sprites.
- An isolated extraction of the icon components and SVG sprite from Cal.diy, the project that inspired the approach.

Together, the experiments produced 375 measured browser navigations.

## SVG delivery strategies in React

The experiments compare three ways of delivering the same SVG artwork.

| Strategy              | Delivery mechanism                                                                                                          |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Inline SVG            | React components render SVG paths directly into the document.                                                               |
| External SVG sprite   | An SVG `<use>` element references a symbol in an external file.                                                             |
| Runtime SVG injection | JavaScript fetches a sprite, inserts its symbols into the document, and references them through local fragment identifiers. |

An inline React icon renders its drawing directly:

```tsx
<svg viewBox="0 0 24 24">{/* Icon paths */}</svg>;
```

An external sprite separates the drawing from the component:

```tsx
<svg viewBox="0 0 24 24">
  <use href="/icons/sprite.svg#calendar" />
</svg>;
```

Runtime injection uses a document-local reference:

```tsx
<svg viewBox="0 0 24 24">
  <use href="#calendar" />
</svg>;
```

In the third strategy, a separate loader fetches the sprite and inserts its symbol definitions into the document.

These examples illustrate the delivery mechanisms. They omit presentation and accessibility attributes that a complete icon component may require.

The strategies differ in JavaScript requirements, resource discovery, caching, and the amount of SVG artwork delivered to the browser.

## Benchmark 1: Inline React icons vs. external SVG sprites

The first experiment uses the same Lucide artwork, React runtime, and production Vite builds.

The inline baseline imports only the icons required by each page. Overlapping glyph modules are shared between routes. It is a controlled implementation of inline React components, rather than a benchmark of the exact `lucide-react` package.

Alongside a small 12-icon demo, I created a synthetic dashboard with a catalog of 500 icons.

| Workload                   | Page A | Page B |
| -------------------------- | -----: | -----: |
| Rendered icon instances    |    400 |    400 |
| Distinct icons             |     40 |     40 |
| Icons shared between pages |     20 |     20 |

The two pages therefore require 60 distinct drawings.

I compared three alternatives:

- Inline React components with route-level imports.
- A shared external sprite containing the 60 required icons.
- An external sprite containing the complete 500-icon catalog.

The 60-icon sprite was scoped manually for this experiment. The project does not implement automatic route-based sprite splitting.

### JavaScript bundle size vs. total network payload

The following values are compressed response bodies in bytes.

| Strategy               | First-page JS | First-page total | Two-page total |
| ---------------------- | ------------: | ---------------: | -------------: |
| Inline SVG             |        50,079 |           51,586 |         54,696 |
| SVG sprite (60 icons)  |        46,849 |           52,481 |         53,674 |
| SVG sprite (500 icons) |        46,849 |           73,589 |         74,783 |

Total payload includes compressed HTML, CSS, JavaScript, and the SVG sprite when requested. Each response is compressed separately.

:::figure{label="FIG. 01" meta="SYNTHETIC DASHBOARD / PAYLOAD" caption="First-page total in compressed bytes. The scoped sprite adds 895 bytes to the initial download; the full catalog adds 22,003." width="full"}
<svg viewBox="0 0 660 230" role="img" aria-labelledby="fig-payload-bars">
  <title id="fig-payload-bars">First-page total compressed bytes. Inline SVG: 51,586. Sprite with 60 icons: 52,481. Sprite with 500 icons: 73,589.</title>
  <g class="font-body">
    <text x="16" y="24" font-size="10" class="fill-foreground">First-page total, compressed bytes</text>
    <g font-size="10" class="fill-foreground">
      <text x="16" y="70">Inline SVG</text>
      <text x="16" y="120">Sprite, 60 icons</text>
      <text x="16" y="170">Sprite, 500 icons</text>
    </g>
    <rect x="200" y="56" width="308" height="24" rx="3" class="fill-faint"/>
    <rect x="200" y="106" width="314" height="24" rx="3" class="fill-faint"/>
    <rect x="200" y="156" width="440" height="24" rx="3" class="fill-accent/50"/>
    <g font-size="9.5" text-anchor="end" class="font-mono fill-surface-2">
      <text x="500" y="72">51,586</text>
      <text x="506" y="122">52,481</text>
      <text x="632" y="172">73,589</text>
    </g>
    <text x="16" y="216" font-size="9" class="fill-muted">Scoped sprite: +1.73% against inline · full-catalog sprite: +42.65%</text>
  </g>
</svg>
:::

Relative to inline components:

| Metric                   | 60-icon sprite | 500-icon sprite |
| ------------------------ | -------------: | --------------: |
| First-page JavaScript    |         −6.45% |          −6.45% |
| First-page total payload |         +1.73% |         +42.65% |
| Two-page total payload   |         −1.87% |         +36.72% |

The scoped sprite moved 3,230 gzip bytes out of JavaScript but added 895 bytes to the initial download.

The full-catalog sprite produced the same JavaScript reduction while adding 22,003 bytes to the initial payload.

The distinction matters: moving icon definitions out of JavaScript does not remove the need to deliver those definitions.

Rendering an icon repeatedly also does not mean repeatedly shipping its JavaScript definition. The inline baseline reuses imported components.

### Does a smaller JavaScript bundle improve LCP?

I measured 15 samples per condition, including a first visit, a repeat visit, and navigation to the second dashboard page.

The first-page median timings were:

| Strategy               | LCP (ms) | Icon geometry ready (ms) |
| ---------------------- | -------: | -----------------------: |
| Inline SVG             |      796 |                      791 |
| SVG sprite (60 icons)  |      768 |                      872 |
| SVG sprite (500 icons) |      772 |                    1,019 |

:::figure{label="FIG. 02" meta="SYNTHETIC DASHBOARD / FIRST PAGE" width="full" caption="Median timings per strategy. The text paints before the icons resolve in each variant; the gap grows with the sprite's size."}
<svg viewBox="0 0 660 290" role="img" aria-labelledby="fig-lcp-geometry">
  <title id="fig-lcp-geometry">Median first-page timings. Inline SVG: text painted at 796 ms, icons resolved at 791 ms. Sprite with 60 icons: text at 768 ms, icons at 872 ms. Sprite with 500 icons: text at 772 ms, icons at 1,019 ms.</title>
  <g class="font-body">
    <circle cx="16" cy="24" r="4" class="fill-muted"/>
    <text x="28" y="28" font-size="9.5" class="fill-muted">Text painted (LCP)</text>
    <circle cx="170" cy="24" r="4" class="fill-accent"/>
    <text x="182" y="28" font-size="9.5" class="fill-muted">Icons resolved (geometry)</text>
    <g font-size="10" class="fill-foreground">
      <text x="16" y="74">Inline SVG</text>
      <text x="16" y="144">Sprite, 60 icons</text>
      <text x="16" y="214">Sprite, 500 icons</text>
    </g>
    <g font-size="9" class="fill-muted">
      <text x="16" y="90" class="font-mono">LCP 796 · icons 791</text>
      <text x="16" y="160" class="font-mono">LCP 768 · icons 872</text>
      <text x="16" y="230" class="font-mono">LCP 772 · icons 1,019</text>
    </g>
    <path d="M516 70 H518" stroke-width="2" fill="none" class="stroke-border"/>
    <path d="M507 140 H549" stroke-width="2" fill="none" class="stroke-border"/>
    <path d="M509 210 H608" stroke-width="2" fill="none" class="stroke-border"/>
    <circle cx="518" cy="70" r="4" class="fill-muted"/>
    <circle cx="516" cy="70" r="4" class="fill-accent"/>
    <circle cx="507" cy="140" r="4" class="fill-muted"/>
    <circle cx="549" cy="140" r="4" class="fill-accent"/>
    <circle cx="509" cy="210" r="4" class="fill-muted"/>
    <circle cx="608" cy="210" r="4" class="fill-accent"/>
    <path d="M200 260 H640" fill="none" class="stroke-border"/>
    <g font-size="9" text-anchor="middle" class="font-mono fill-muted">
      <text x="200" y="276">0 ms</text>
      <text x="400" y="276">500 ms</text>
      <text x="600" y="276">1,000 ms</text>
    </g>
  </g>
</svg>
:::

The scoped sprite improved median LCP by 28 ms, while the icon geometry measurement increased by 81 ms.

The LCP element was the dashboard heading, not an icon. Text could paint while the icons still waited for their external resource.

This is a limitation of using LCP alone to evaluate icon delivery. An improvement in the page's largest contentful paint does not establish earlier availability of every visual element.

I used a custom `geometryReady` measurement to investigate that difference. After React commits, the benchmark polls `getBBox()` until every rendered icon has a nonempty bounding box, then records the following animation frame.

This measurement:

- Includes rendered icons below the fold.
- Measures resolved SVG geometry rather than exact pixel visibility.
- Can itself trigger layout through polling.

It is a diagnostic measurement, not a standardized Web Vital.

Screenshots taken after measurement had identical pixels across the variants at the recorded viewport. That supports eventual visual equivalence, without establishing when each icon first became visible.

### How browser caching changes the comparison

The inline baseline and both sprite alternatives use the same HTTP cache policy for static resources.

Each benchmark journey starts with an empty HTTP cache, followed by a repeat visit to the first page and a visit to the second page.

| Strategy               | First visit A (B) | Repeat A (B) | New page B (B) |
| ---------------------- | ----------------: | -----------: | -------------: |
| Inline SVG             |            51,586 |          569 |          3,110 |
| SVG sprite (60 icons)  |            52,481 |          570 |          1,193 |
| SVG sprite (500 icons) |            73,589 |          574 |          1,194 |

The scoped sprite recovered its initial payload overhead when the browser visited the second distinct page. Across the A-to-B journey, it transferred 1.87% fewer compressed bytes than inline components.

Repeating the first page did not produce the same advantage. The inline version also reused its cached JavaScript, CSS, and icon modules.

Less transferred data did not necessarily produce earlier icon availability on subsequent visits:

| Strategy               | Repeat A geometry (ms) | New page B geometry (ms) |
| ---------------------- | ---------------------: | -----------------------: |
| Inline SVG             |                    342 |                      482 |
| SVG sprite (60 icons)  |                    376 |                      529 |
| SVG sprite (500 icons) |                    390 |                      534 |

These were ordinary document navigations with retained HTTP cache, not client-side SPA route changes.

Caching is a property of the delivery policy. It is not an advantage exclusive to SVG sprites.

## Benchmark 2: SVG injection vs. inline and native external references

The second experiment uses the icon implementation from Cal.diy at [commit `56da01b`](https://github.com/calcom/cal.diy/tree/56da01b4b1664894b784aca636eccab0c56cc141).

I extracted its actual `Icon`, `IconSprites`, `classNames`, `IconGrid`, and checked-in SVG sprite into temporary Vite fixtures. The relevant runtime dependencies were pinned to versions from the source lockfile.

The source checkout remained unchanged.

Cal.diy's implementation differs from my reference project. It uses `react-inlinesvg` to fetch the sprite and inject symbols into the document. Its icon component references those symbols through document-local fragment identifiers.

I compared:

| Strategy           | Implementation                                                              |
| ------------------ | --------------------------------------------------------------------------- |
| Original injection | Cal.diy's extracted components and runtime sprite loader.                   |
| Inline SVG         | Generated React components using the same SVG artwork.                      |
| Native external    | A copied component modified to reference the same external sprite directly. |

The native external variant was an experimental alternative. I did not deploy a change to Cal.diy.

### Compare the complete 156-icon showcase

The checked-in sprite contains 156 symbols and compresses to 7,925 bytes with gzip.

The extracted showcase renders all 156 icons in regular and filled variants, producing 312 rendered icon instances. It also reproduces the two sprite mounts found in the source root layout and icon showcase page.

First-visit compressed response bodies:

| Strategy           | JavaScript (B) | Total payload (B) |
| ------------------ | -------------: | ----------------: |
| Original injection |         60,994 |            69,712 |
| Inline SVG         |         61,848 |            62,639 |
| Native external    |         53,682 |            62,406 |

The original injection strategy shipped 1.38% less JavaScript than inline components, while transferring 11.29% more total bytes.

Using native external references instead removed 7,312 gzip bytes from the original JavaScript path, a reduction of 11.99%.

Both sprite strategies delivered the same SVG file. The JavaScript difference includes the removed loader path and resulting bundling changes. It is not an isolated measurement of the published size of `react-inlinesvg`.

### Compare loading behavior

First-visit median timings, measured from navigation start:

| Strategy           | LCP (ms) | Icon geometry ready (ms) |
| ------------------ | -------: | -----------------------: |
| Original injection |      792 |                    1,120 |
| Inline SVG         |      844 |                      836 |
| Native external    |      772 |                      913 |

The original injection implementation painted text earlier than inline components but resolved icon geometry 284 ms later.

The native external alternative resolved geometry earlier than runtime injection, while remaining slower than inline components for this measurement.

The difference also persisted with warm HTTP cache:

| Strategy           | Repeat-visit LCP (ms) | Icon geometry ready (ms) |
| ------------------ | --------------------: | -----------------------: |
| Original injection |                   296 |                      412 |
| Inline SVG         |                   320 |                      315 |
| Native external    |                   352 |                      352 |

Only HTML response bodies transferred during these repeat visits. The JavaScript runtime still restarted as part of document navigation.

These measurements describe the combined delivery and rendering paths. They do not isolate the CPU cost of the injection library.

The original library made one sprite request, despite the two mounts, but inserted 312 symbol elements representing two copies of the 156-symbol catalog.

Request caching avoided a second download. It did not remove the second injected SVG tree in this fixture.

The DOM counts do not establish a memory or rendering-cost improvement for another strategy.

## Why the number of icons in a sprite matters

A large application repository does not necessarily require a large icon catalog on every route.

To investigate catalog scope, I used a TypeScript AST inventory to identify direct `Icon` calls in the Cal.diy source.

| Inventory                   | Count |
| --------------------------- | ----: |
| Direct JSX callsites        |    81 |
| Files containing callsites  |    43 |
| Literal callsites           |    49 |
| Dynamic or other callsites  |    32 |
| Distinct literal icon names |    22 |

Dynamic expressions and wrapper props such as `StartIcon` and `EndIcon` were outside the inventory's complete resolution.

The 22 names therefore represent a diagnostic subset, rather than Cal.diy's complete icon usage or the footprint of a measured application route.

I used those names in a separate workload. The inline implementation includes only the 22 selected drawings, while the sprite implementations still load all 156 symbols.

| Strategy           | Gzip JavaScript (B) | Total gzip payload (B) |
| ------------------ | ------------------: | ---------------------: |
| Original injection |              60,320 |                 69,044 |
| Inline SVG         |              54,326 |                 55,121 |
| Native external    |              53,034 |                 61,761 |

In this workload, the original injection strategy transferred 11.03% more JavaScript and 25.26% more total bytes than inline components.

Even the native external alternative transferred more total bytes than inline components, despite having a smaller JavaScript bundle.

The workload demonstrates how the ratio between the available catalog and the icons actually needed by a page can change the comparison.

It does not establish that Cal.diy users experience these differences in production.

## Benchmark methodology and reproduction

Both experiments ran on October 27, 2026, using local production Vite builds and Playwright.

| Environment                | Configuration                   |
| -------------------------- | ------------------------------- |
| Node.js                    | 24.18.0                         |
| Vite                       | 7.3.5                           |
| Playwright                 | 1.62.0                          |
| Browser                    | Headless Chromium 151.0.7922.34 |
| Operating system           | Linux x64                       |
| CPU                        | AMD Ryzen 5 5600G               |
| Viewport                   | 1440 × 1000                     |
| Download limit             | 200,000 bytes/s                 |
| Configured network latency | 150 ms                          |
| CPU slowdown               | 4×                              |
| HTTP delivery              | Local HTTP/1.1 with gzip        |
| Samples                    | 15 per condition                |

The first experiment produced 195 measured navigations. The second produced 180.

Fixture order reversed on alternate rounds. Each fixture began with a fresh browser context, followed by the relevant repeat and next-page navigations.

HTML responses used `Cache-Control: no-store`. Static JavaScript and SVG resources used the same one-year immutable cache policy.

A production deployment would require versioned asset URLs before applying an immutable cache policy to assets that change between releases.

The runners verify resource lists, response sizes, cache reuse, icon counts, geometry, and the absence of runtime or resource errors. The Cal.diy extraction also verifies dependency versions, source hashes, and the unchanged source checkout.

Brotli sizes were calculated over build artifacts. Browser timing measurements used actual gzip responses.

### Reproduce the measurements

The benchmark revision contains the source fixtures, commands, and recorded samples:

- [Synthetic benchmark report and reproduction instructions](https://github.com/andre-lmarinho/typed-svg-sprite/blob/5d5079105dd92afeda024af1911ca7a4ca72aa13/docs/performance-analysis.md)
- [Cal.diy extraction benchmark and reproduction instructions](https://github.com/andre-lmarinho/typed-svg-sprite/blob/5d5079105dd92afeda024af1911ca7a4ca72aa13/docs/cal-diy-performance-analysis.md)
- [Raw samples and recorded benchmark results](https://github.com/andre-lmarinho/typed-svg-sprite/tree/5d5079105dd92afeda024af1911ca7a4ca72aa13/docs/performance-results)

The synthetic bundle-size comparison can be reproduced from the benchmark repository with Node.js 24:

```sh
npm ci
node benchmarks/run.mjs
```

The browser measurements require the pinned Playwright installation described in the report. The Cal.diy experiment also requires its source checkout and isolated runtime dependencies.

## What these benchmarks do not establish

These are descriptive measurements without a statistical significance test.

The experiments do not measure:

- Complete Next.js application builds, server rendering, hydration, or React Server Component payloads.
- Production CDN delivery or HTTP/2 and HTTP/3 behavior.
- Physical mobile devices or browsers other than Chromium.
- Memory consumption or isolated JavaScript parsing and compilation costs.
- Production user navigation patterns or deployment cache invalidation.

The two experiments also use different artwork and runtime inputs. Their absolute values should not be combined into a single A/B comparison.

The results describe the measured fixtures and extracted components under the recorded conditions.

## When should a React application use SVG sprites?

The measurements suggest different candidates depending on the application's workload.

| Application characteristics                             | Strategy worth evaluating                            |
| ------------------------------------------------------- | ---------------------------------------------------- |
| Few distinct icons per route and effective tree shaking | Inline React components                              |
| Many shared icons across frequently visited routes      | Scoped external SVG sprite                           |
| Existing runtime sprite injection                       | Native external references as a comparative baseline |
| Large catalog with limited route-level usage            | Inline components or smaller sprites                 |

These are starting points for an application-specific evaluation, not universal recommendations.

For an adoption decision, I would measure actual compiled routes and common navigation journeys while preserving the current baseline's tree shaking, code splitting, and cache behavior.

The comparison should include total compressed bytes, JavaScript size, initial rendering, icon readiness, and repeat navigation. A bundle analyzer alone cannot establish the complete loading benefit.

Type safety is also a separate consideration. Generating a TypeScript icon-name union and an SVG sprite from one catalog improves consistency, but TypeScript types are erased during compilation.

I describe that implementation in [generating and validating type-safe SVG sprites](/posts/validating-generated-svg-sprites-in-ci).

The measured performance benefit of SVG sprites remains conditional. A scoped sprite can reduce JavaScript and recover its initial download cost across pages. A full-catalog sprite can increase total network traffic, and earlier text rendering can coexist with later icon availability.

Choosing an icon delivery strategy requires measuring the workload the application actually ships.

## References

- [MDN — SVG use element](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/use)
- [MDN — SVGGraphicsElement.getBBox()](https://developer.mozilla.org/en-US/docs/Web/API/SVGGraphicsElement/getBBox)
- [MDN — HTTP caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching)
- [web.dev — Largest Contentful Paint](https://web.dev/articles/lcp)
- [W3C — Resource Timing](https://www.w3.org/TR/resource-timing/)
