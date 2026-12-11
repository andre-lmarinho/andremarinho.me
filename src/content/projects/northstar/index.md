---
title: Northstar
summary: A dashboard that links product usage to revenue and conversion.
seoDescription: A product analytics dashboard that connects user behavior to revenue, conversion, and activation and shows how each result was measured.
date: 2026-04-12
tags: Next.js, ClickHouse, Data visualization, SVG
alt: Northstar cover diagram linking a usage chart to revenue and conversion
demo:
  alt: Northstar overview with product metrics and charts
  caption: The reconstructed overview shows how Northstar presents product metrics. The numbers are demonstration data.
---

## Context

Event counts alone leave business questions unanswered. A team can know that people used a feature and still not know whether the behavior changed revenue, conversion, or activation.

Northstar organized the product around three distinct objects: an event is a raw fact, a signal is a behavior worth naming, and an outcome is the business result associated with it. For experiments with a holdout, the product compared groups to estimate incremental lift rather than treating correlation as proof.

The data model and dashboard had to carry the same definitions, so readers could see how a result was calculated and which comparison supported it.

## My role

I designed and built the dashboard and worked on the backend and telemetry ingestion with the other two developers. I also chose the architecture and stack and reviewed pull requests.

## Scope

The product covered:

- a guiding metric with its time window, trend, and growth driver;
- revenue, conversion, activation, and time-to-value outcome cards;
- the relationship between signals, users, conversion, influenced value, and lift;
- event and conversion trends, segments, sources, countries, and activation funnels;
- experiment status, significance, and confidence;
- source setup for SDK, server, webhook, and CSV ingestion;
- bespoke SVG charts in Next.js, React, and TypeScript.

The team used ClickHouse for events and analytical queries, and PostgreSQL for workspaces, sources, signals, outcomes, and experiment definitions. SDK events, server events, webhooks, and CSV imports fed the same event model. I also worked with the team on telemetry ingestion and the backend that supported the dashboard.

## Decisions

### Keep the qualifier beside the number

A lift figure needs its comparison, a conversion rate needs its window, and an experiment needs its confidence and status. Those details were part of the component hierarchy rather than detached notes.

### Carry one model through the whole interface

Event, signal, and outcome remained distinct from instrumentation through reporting. The dashboard could then show both what happened and which business result the product associated with it.

:::figure{label="FIG. 01" meta="NORTHSTAR / MODEL" caption="Four ingestion paths feed one event model. Events, signals and outcomes stay distinct, and the dashboard reads all three." width="full"}
<svg viewBox="0 0 660 230" role="img" aria-labelledby="fig-northstar-model">
  <title id="fig-northstar-model">SDK events, server events, webhooks and CSV imports enter one event model. Events are raw facts; signals name behaviors worth tracking; outcomes record business results. The dashboard reads events, signals and outcomes together.</title>
  <defs>
    <marker id="fig-northstar-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0 L8 4 L0 8" fill="none" stroke-width="1.5" class="stroke-faint"/>
    </marker>
  </defs>
  <g class="font-body" text-anchor="middle">
    <g class="fill-surface-2 stroke-border">
      <rect x="8" y="30" width="136" height="32" rx="4"/>
      <rect x="8" y="76" width="136" height="32" rx="4"/>
      <rect x="8" y="122" width="136" height="32" rx="4"/>
      <rect x="8" y="168" width="136" height="32" rx="4"/>
      <rect x="208" y="88" width="120" height="48" rx="4"/>
      <rect x="352" y="88" width="120" height="48" rx="4"/>
      <rect x="496" y="88" width="156" height="48" rx="4"/>
    </g>
    <g font-size="9.5" class="fill-foreground">
      <text x="76" y="50">SDK events</text>
      <text x="76" y="96">Server events</text>
      <text x="76" y="142">Webhooks</text>
      <text x="76" y="188">CSV imports</text>
      <text x="268" y="108">Event</text>
      <text x="268" y="122" font-size="8.5" class="fill-muted">raw fact</text>
      <text x="412" y="108">Signal</text>
      <text x="412" y="122" font-size="8.5" class="fill-muted">behavior worth naming</text>
      <text x="574" y="108">Outcome</text>
      <text x="574" y="122" font-size="8.5" class="fill-muted">business result</text>
    </g>
    <g fill="none" marker-end="url(#fig-northstar-arrow)" class="stroke-faint">
      <path d="M144 46 H176 V112 H208"/>
      <path d="M144 92 H208"/>
      <path d="M144 138 H176 V112 H208"/>
      <path d="M144 184 H176 V112 H208"/>
      <path d="M328 112 H352"/>
      <path d="M472 112 H496"/>
    </g>
    <text x="330" y="210" font-size="9" class="fill-muted">The dashboard reads events, signals and outcomes from the same model.</text>
  </g>
</svg>
:::

### Draw the charts for the questions being asked

Bespoke SVG charts kept the visual language consistent and gave the interface control over annotations, states, and hierarchy without shipping a general-purpose charting library.

## Disclosure

The client asked not to be named. "Northstar," its identity, company, data, values, integrations, and interface were created or altered for this portfolio reconstruction. The overview shows a guiding metric, a 90-day trend, outcome cards, experiments, and the Signals to Outcomes table.

The product model, delivered capabilities, and my responsibilities describe the engagement. The screenshot uses illustrative users, events, values, lift figures, and confidence levels; it does not show the client's performance or original interface. No client repository or production metric is public.
