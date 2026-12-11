---
title: Meu Condomínio
summary: An app for condo finances and resident access.
seoDescription: "In beta with more than 20 users: a client app for managing condominium finances and giving residents access to condominium information."
date: 2026-11-07
tags: Next.js, TypeScript, tRPC, Supabase, PostgreSQL, pgTAP
alt: Meu Condomínio cover diagram connecting a financial ledger to its record history
---

## Context

I built Meu condomínio for a client to track income, expenses, and monthly fees. It keeps a financial history so a manager can explain a correction even if someone else entered it.

The app is in beta with more than 20 users. We are testing what information residents can access, how easily they can find it, and which features they need. What we learn will guide what we build next.

## My role

I built the current product foundation, including the financial model, application and public site, authentication, tenant isolation, tests, and deployment pipeline. I also implemented mobile installation support and the navigation improvement described below.

## Scope

The application tracks income, expenses, opening balances, and monthly fees by unit. Users can filter movements, record partial payments where allowed, and review the history of a correction or cancellation. Onboarding covers the initial condominium setup.

The monorepo separates the authenticated Next.js application from the public site. Domain services, a typed tRPC API, shared UI, and Supabase clients live in separate packages. PostgreSQL holds the financial records and Supabase Auth handles sign-in.

## Decisions

### Keep the previous financial fact

A correction or cancellation creates a new movement revision instead of overwriting the previous value. The history retains the earlier record, reason, and time of the change. Financial facts and the cash balance are updated in the same transaction, so the balance can be reconstructed from the records.

:::figure{label="FIG. 01" meta="MEU CONDOMÍNIO / REVISIONS" caption="Illustrative sequence. Each correction or cancellation adds a revision, so the earlier record stays in the history."}
<svg viewBox="0 0 360 300" role="img" aria-labelledby="fig-revision-chain">
  <title id="fig-revision-chain">A movement starts as revision one, the original entry. A correction adds revision two with its reason and time, and a cancellation adds revision three. Each earlier revision remains in the history.</title>
  <defs>
    <marker id="fig-revision-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0 L8 4 L0 8" fill="none" stroke-width="1.5" class="stroke-faint"/>
    </marker>
  </defs>
  <g class="font-body" text-anchor="middle">
    <g class="fill-surface-2 stroke-border">
      <rect x="60" y="30" width="240" height="50" rx="4"/>
      <rect x="60" y="112" width="240" height="50" rx="4"/>
      <rect x="60" y="194" width="240" height="50" rx="4" class="stroke-accent"/>
    </g>
    <g font-size="10" class="fill-foreground">
      <text x="180" y="50" class="font-mono">Revision 1</text>
      <text x="180" y="66" font-size="9" class="fill-muted">original entry</text>
      <text x="180" y="132" class="font-mono">Revision 2</text>
      <text x="180" y="148" font-size="9" class="fill-muted">correction · reason · time</text>
      <text x="180" y="214" class="font-mono fill-accent">Revision 3</text>
      <text x="180" y="230" font-size="9" class="fill-muted">cancellation · reason · time</text>
    </g>
    <g fill="none" marker-end="url(#fig-revision-arrow)" class="stroke-faint">
      <path d="M180 80 V112"/>
      <path d="M180 162 V194"/>
    </g>
    <text x="180" y="272" font-size="9" class="fill-muted">The balance is updated in the same transaction.</text>
  </g>
</svg>
:::

### Enforce the condominium boundary in the database

Users only see condominiums where they are members. Row Level Security and composite foreign keys protect tenant boundaries; financial RPCs check membership and serialize writes for the condominium. Database tests run migrations against a clean database and use pgTAP to check permissions and financial invariants.

### Make the next screen ready sooner

I prefetched the main routes, ran their queries in parallel, and removed a repeated membership query from authenticated tRPC calls. I also waited for classifications before displaying the setup checklist, so it did not flash with incomplete data.

In a desktop browser comparison, the time until the settings form became usable fell by **94%** on a return visit in the same session. The measurement ended when the fields and button were enabled. The browser's HTTP cache was left intact.

The app supports installation from mobile browsers. Installation and layout on physical devices, recovery targets, restore drills, and billing under concurrent use remain open. The cover illustrates the financial model.
