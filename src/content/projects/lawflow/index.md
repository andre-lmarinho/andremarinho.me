---
title: LawFlow
summary: A CRM for law firms to manage leads and proposals.
seoDescription: A CRM I built from architecture to deployment for law firms to manage leads, follow-ups, proposals, and client acceptance.
date: 2026-06-15
tags: Next.js, tRPC, Supabase, Asaas, Playwright
link: https://www.lawflowhub.com/
alt: LawFlow cover diagram showing leads progressing from proposals to acceptance
demo:
  alt: LawFlow pipeline showing contact cards at each stage of the sales process
  caption: The sales pipeline shows where each contact stands. Contact names are masked.
---

## Context

When leads live across messages, notes, and individual follow-ups, opportunities disappear without anyone deciding to lose them. LawFlow puts that work in one flow, from intake and qualification to proposal, acceptance, and follow-up.

## My role

I was the sole developer responsible for the implementation now in production, from architecture and product workflows to the interface, API, data model, authentication, tenant isolation, billing, tests, and deployment.

The work spanned two engagements. I delivered the backend and deployment in the first. In the second, I took responsibility for the complete product, reworking the interface and extending the backend into the production system described here.

## Scope

- A drag-and-drop commercial pipeline that derives client status from each stage.
- Client records with legal area, lead source, urgency, owner, and interaction history.
- Scheduled activities and in-app reminders.
- Proposals created in the CRM, exported to PDF, and shared through a public page where the client can accept without an account.
- Reusable message templates and a fee simulator based on costs, taxes, billable hours, and target margin.
- Team invitations, owner-only settings, guided onboarding, and subscription management.
- Two Next.js applications in one Turborepo: the authenticated product and its marketing site.

## Performance and testing

For the pipeline, I moved the card immediately in the local cache, then reconciled with the server, using a snapshot, rollback, and refetch to recover from failures. In an isolated test with two sequential round trips to Supabase in São Paulo, this removed roughly 350–700 milliseconds of waiting before visible feedback. The card moved within one frame while the server processed the change. A failed update still rolls back without an explanatory notification.

:::benchmark{label="Benchmark / LawFlow · pipeline" before="~350–700 ms" after="one frame" before-label="Mutation and refetch" after-label="Optimistic update" note="Time before visible feedback · isolated test with two sequential round trips to Supabase in São Paulo · the server still validates the change"}
:::

The complete path from clicking Log in to a rendered CRM initially took ≈7,441ms. Under high server latency, the same path could exceed 15,000ms. Session hydration, workspace resolution, billing, bootstrap, and screen data ran in sequence in the browser. I moved the authorised bootstrap to the server and hydrated the frontend from the resulting snapshot. During implementation, approximate averages for the full flow fell to ≈760ms, an ≈90% reduction. The final raw traces, run count, and measurement tool were not preserved. The [login waterfall article](/posts/removing-login-dashboard-waterfall) explains the dependency changes, authorization boundary and measurement limits.

:::benchmark{label="Benchmark / LawFlow · login" before="≈7,441 ms" after="≈760 ms" before-label="Client waterfall" after-label="Server bootstrap" note="Login click to rendered CRM · approximate averages recorded during implementation · final raw traces and run count not preserved"}
:::

The end-to-end suite covers the paths whose failure would affect the operation directly: authentication, pipeline, proposals, the public acceptance page, and subscription billing.

## Decisions

### Keep tenant boundaries explicit

Every domain record carries a `workspace_id`. A protected tRPC procedure resolves the caller and workspace, a service owns the business rule, and a repository performs an explicitly scoped query with explicit column selection. The backend enforces isolation on each query.

:::figure{label="FIG. 01" meta="LAWFLOW / TENANT BOUNDARY" caption="Every read passes through the same chain. The workspace comes from the verified caller, and each query carries the workspace filter."}
<svg viewBox="0 0 360 300" role="img" aria-labelledby="fig-lawflow-boundary">
  <title id="fig-lawflow-boundary">Request chain for a protected read: the tRPC procedure resolves the caller and workspace, the service applies the business rule, the repository runs a scoped query with explicit columns, and PostgreSQL returns rows filtered by workspace_id.</title>
  <defs>
    <marker id="fig-boundary-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0 L8 4 L0 8" fill="none" stroke-width="1.5" class="stroke-faint"/>
    </marker>
  </defs>
  <g class="font-body" text-anchor="middle">
    <g class="fill-surface-2 stroke-border">
      <rect x="60" y="30" width="240" height="40" rx="4"/>
      <rect x="60" y="92" width="240" height="40" rx="4"/>
      <rect x="60" y="154" width="240" height="40" rx="4"/>
      <rect x="60" y="216" width="240" height="40" rx="4" class="stroke-accent"/>
    </g>
    <g font-size="10" class="fill-foreground">
      <text x="180" y="47">tRPC procedure</text>
      <text x="180" y="109">Service</text>
      <text x="180" y="171">Repository</text>
      <text x="180" y="233" class="fill-accent">PostgreSQL</text>
    </g>
    <g font-size="8.5" class="fill-muted">
      <text x="180" y="60">resolves caller and workspace</text>
      <text x="180" y="122">applies the business rule</text>
      <text x="180" y="184">scoped query, explicit columns</text>
      <text x="180" y="246">rows filtered by <tspan class="font-mono">workspace_id</tspan></text>
    </g>
    <g fill="none" marker-end="url(#fig-boundary-arrow)" class="stroke-faint">
      <path d="M180 70 V92"/>
      <path d="M180 132 V154"/>
      <path d="M180 194 V216"/>
    </g>
  </g>
</svg>
:::

### Aggregate revenue in the database

The first dashboard implementation transported accepted proposals to Node and aggregated them in JavaScript. I promoted the acceptance date from JSON to a queryable column and moved revenue aggregation into Postgres, so the cost no longer grows by shipping the full proposal history across the network. At around 1,000 proposals, the payload fell from 1–3 MB to under 1 KB.

### Handle billing retries safely

Billing webhook events are authenticated, persisted before processing, and handled idempotently so a gateway retry cannot apply the same transition twice.

### Persist notification candidates in one batch

Reminder calculations return candidate rows, which the repository inserts in one batch while ignoring existing deduplication keys. A redundant partial-index predicate initially prevented the conflict target from matching. The [upsert article](/posts/partial-index-supabase-upsert) explains the index change and why conflicts preserve the existing notification.

### Page through notification history by position

Read notifications use a timestamp-and-ID cursor with a stable descending order. The [pagination article](/posts/postgres-cursor-timestamp-and-id) covers timestamp ties, the extra row used to detect another page and the limits of the available indexes.

## Disclosure

LawFlow is a [live, client-owned product](https://www.lawflowhub.com/) with subscription-based access. The production implementation described here is my work. Subscriber and revenue figures remain private.
