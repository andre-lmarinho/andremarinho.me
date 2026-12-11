---
title: Create MVP
category: developer-tool
summary: A CLI for scaffolding SaaS projects.
seoDescription: An open-source npm CLI I built to scaffold SaaS projects using the same foundation I use in production.
date: 2026-07-07
tags: TypeScript, Turborepo, Next.js, tRPC, Prisma, Better Auth
link: https://www.npmjs.com/package/@andre.marinho/create-mvp
alt: Create MVP cover diagram connecting the command line to an app, database, and authentication
---

```bash
npx @andre.marinho/create-mvp
```

## Context

By the third time I assembled the same SaaS foundation, I was copying files and revisiting the same questions: where the product and marketing surfaces should split, how types should travel from database to browser, where authentication should live, and what belonged in CI before the first feature.

create-mvp packages that recurring setup so I can start a new project without assembling it again.

## My role

I created and maintain create-mvp. I extracted the recurring foundation from my product work, chose its boundaries, implemented the CLI and template, connected the stack, wrote its tests and delivery workflows, documented the architectural decisions, and published the package on npm.

## Scope

The CLI scaffolds:

- a Turborepo monorepo with separate Next.js apps for the product and marketing site;
- an end-to-end type-safe API with tRPC and Zod;
- Prisma against PostgreSQL as the data layer;
- Better Auth handling identity, sessions, and cookies through the Prisma adapter;
- a shared UI foundation;
- the initial authentication slice and its migrations;
- tests and CI from the first commit;
- a release workflow hardened against common supply-chain risks.

Product-specific models, features, and business integrations are deliberately absent. I leave those decisions to each project.

The initial authentication setup needs changes before production: it does not require email verification, includes no email transport, and accepts passwords as short as six characters.

## Evidence

The package is published on [npm](https://www.npmjs.com/package/@andre.marinho/create-mvp), and the [source is public on GitHub](https://github.com/andre-lmarinho/create-app-mvp). The repository exposes the template, tests, release workflow, and all 35 decision records for inspection.

:::source{title="create-mvp — Architecture decision records" href="https://github.com/andre-lmarinho/create-app-mvp/blob/0d617a39b391709c1c4bf08bd45e68b2ef902305/docs/decisions.md" meta="35 records · github.com" action="Read the decisions"}
:::

## Decisions

### Make types travel through the whole path

Prisma defines the data model, Better Auth uses its adapter, and tRPC with Zod carries validated types into React without a separate client-generation step. The goal is one connected path from database to browser rather than a collection of installed libraries.

:::figure{label="FIG. 01" meta="CREATE-MVP / TYPE PATH" caption="The data model defines the types. Each layer receives them from the layer before, so the browser receives the validated contract without a generated client." width="full"}
<svg viewBox="0 0 660 150" role="img" aria-labelledby="fig-type-path">
  <title id="fig-type-path">A connected type path from database to browser. Prisma defines the data model. Better Auth uses the Prisma adapter for identity. tRPC with Zod carries validated types. React receives those types without a separate client-generation step.</title>
  <defs>
    <marker id="fig-type-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0 L8 4 L0 8" fill="none" stroke-width="1.5" class="stroke-faint"/>
    </marker>
  </defs>
  <g class="font-body" text-anchor="middle">
    <g class="fill-surface-2 stroke-border">
      <rect x="8" y="46" width="132" height="56" rx="4"/>
      <rect x="176" y="46" width="132" height="56" rx="4"/>
      <rect x="344" y="46" width="132" height="56" rx="4"/>
      <rect x="512" y="46" width="140" height="56" rx="4" class="stroke-accent"/>
    </g>
    <g font-size="10" class="fill-foreground">
      <text x="74" y="70">Prisma</text>
      <text x="242" y="70">Better Auth</text>
      <text x="410" y="70">tRPC + Zod</text>
      <text x="582" y="70" class="fill-accent">React</text>
    </g>
    <g font-size="8.5" class="fill-muted">
      <text x="74" y="86">data model</text>
      <text x="242" y="86">adapter · sessions</text>
      <text x="410" y="86">validated types</text>
      <text x="582" y="86">no client generation</text>
    </g>
    <g fill="none" marker-end="url(#fig-type-arrow)" class="stroke-faint">
      <path d="M140 74 H176"/>
      <path d="M308 74 H344"/>
      <path d="M476 74 H512"/>
    </g>
    <text x="330" y="132" font-size="9" class="fill-muted">Database to browser: one path, one set of types.</text>
  </g>
</svg>
:::

### Treat rationale as part of the output

Each Architecture Decision Record explains the chosen approach, the alternatives, and the reason for the choice. Writing them helped me find decisions I could not yet justify, while I could still change them.

## Outcome

The same foundation now supports four products running in production. I can version and reuse the setup as it evolves.
