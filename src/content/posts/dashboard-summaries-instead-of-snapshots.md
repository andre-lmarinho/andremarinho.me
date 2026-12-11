---
title: "Reducing N+1 Requests with a PostgreSQL Read Model in Supabase"
description: How a dedicated PostgreSQL read model replaced per-plan snapshot requests with one Supabase RPC, reducing median dashboard data-loading time by 69.77% in a controlled benchmark.
date: 2026-09-26
tags: PostgreSQL, Supabase, Performance, Read Models, Architecture
project: turistar
---

Fetching related records in parallel can reduce waiting time, but it does not eliminate the cost of making separate requests or transferring unnecessary data.

The dashboard in [Turistar](/projects/turistar), a collaborative travel planner, shows trip cards and a map of destinations. It needs dates, coordinates, cover images, and activity counts. It was also fetching the itinerary snapshot associated with each destination so the application could count those activities.

I replaced that loading path with a dedicated PostgreSQL read model exposed through one Supabase RPC.

In a controlled benchmark with 50 plans containing 40 activities each and 30 ms of added database API latency, median data-loading time fell from 129.10 ms to 39.03 ms, a reduction of 69.77%.

The change shipped in [PR #518](https://github.com/andre-lmarinho/turistar/pull/518). The dashboard now receives the data it needs to display, while PostgreSQL reads the snapshots required to calculate those values.

The measurements cover HTTP requests through parsed JSON, not complete page rendering.

## Parallel requests do not eliminate the N+1 problem

Before the change, the dashboard loaded plans and destinations through separate paths, including a snapshot request for each destination.

An itinerary snapshot contains the days and activity records used by the planner. Most of that content has no use in a dashboard summary.

The application received and parsed each snapshot to derive an activity count.

The [historical repository implementation](https://github.com/andre-lmarinho/turistar/blob/151498387e729ca5759137a7de6a37686452a817/src/features/plan/repositories/PlanRepository.ts) already executed those snapshot requests through `Promise.all`.

The loading pattern made one request per destination:

:::figure{label="FIG. 01" meta="TURISTAR / DASHBOARD" caption="Per-destination snapshots return full itineraries so the application can count activities. The read model returns the counts with the summary." width="full"}
<svg viewBox="0 0 660 210" role="img" aria-labelledby="fig-dashboard-read-model">
  <title id="fig-dashboard-read-model">Before the change, the dashboard fetched one full itinerary snapshot per destination and counted activities in the application. After the change, one summary RPC returns plan fields and activity counts calculated by PostgreSQL.</title>
  <defs>
    <marker id="fig-dashboard-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0 L8 4 L0 8" fill="none" stroke-width="1.5" class="stroke-faint"/>
    </marker>
  </defs>
  <g class="font-body" text-anchor="middle">
    <rect x="4" y="4" width="320" height="196" rx="6" fill="none" stroke-dasharray="4 4" class="stroke-border"/>
    <text x="16" y="24" font-size="10.5" text-anchor="start" class="fill-foreground">Before: per-destination snapshots</text>
    <rect x="104" y="40" width="120" height="26" rx="4" class="fill-surface-2 stroke-border"/>
    <text x="164" y="57" font-size="10" class="fill-foreground">Dashboard</text>
    <path d="M164 66 V80 M62 80 H266" fill="none" class="stroke-faint"/>
    <path d="M62 80 V90" fill="none" marker-end="url(#fig-dashboard-arrow)" class="stroke-faint"/>
    <path d="M164 80 V90" fill="none" marker-end="url(#fig-dashboard-arrow)" class="stroke-faint"/>
    <path d="M266 80 V90" fill="none" marker-end="url(#fig-dashboard-arrow)" class="stroke-faint"/>
    <g class="fill-surface-2 stroke-border">
      <rect x="20" y="90" width="84" height="24" rx="3"/>
      <rect x="122" y="90" width="84" height="24" rx="3"/>
      <rect x="224" y="90" width="84" height="24" rx="3"/>
    </g>
    <g font-size="9.5" class="fill-foreground">
      <text x="62" y="106">snapshot A</text>
      <text x="164" y="106">snapshot B</text>
      <text x="266" y="106">snapshot C</text>
    </g>
    <path d="M62 114 V130" fill="none" marker-end="url(#fig-dashboard-arrow)" class="stroke-faint"/>
    <path d="M164 114 V130" fill="none" marker-end="url(#fig-dashboard-arrow)" class="stroke-faint"/>
    <path d="M266 114 V130" fill="none" marker-end="url(#fig-dashboard-arrow)" class="stroke-faint"/>
    <rect x="56" y="130" width="216" height="26" rx="4" class="fill-surface-2 stroke-border"/>
    <text x="164" y="147" font-size="9.5" class="fill-foreground">Count activities in Node.js</text>
    <text x="164" y="178" font-size="9" class="fill-muted">3 requests · full snapshots transferred</text>

    <rect x="336" y="4" width="320" height="196" rx="6" fill="none" stroke-dasharray="4 4" class="stroke-accent"/>
    <text x="348" y="24" font-size="10.5" text-anchor="start" class="fill-accent">After: one summary RPC</text>
    <rect x="436" y="40" width="120" height="26" rx="4" class="fill-surface-2 stroke-border"/>
    <text x="496" y="57" font-size="10" class="fill-foreground">Dashboard</text>
    <path d="M496 66 V96" fill="none" marker-end="url(#fig-dashboard-arrow)" class="stroke-accent"/>
    <rect x="386" y="96" width="220" height="26" rx="4" class="fill-accent/7 stroke-accent"/>
    <text x="496" y="113" font-size="9.5" class="font-mono fill-accent">get_user_plan_summaries</text>
    <path d="M496 122 V138" fill="none" marker-end="url(#fig-dashboard-arrow)" class="stroke-accent"/>
    <rect x="356" y="138" width="280" height="34" rx="4" class="fill-surface-2 stroke-border"/>
    <text x="496" y="153" font-size="9.5" class="fill-foreground">PostgreSQL counts activities</text>
    <text x="496" y="166" font-size="9" class="fill-muted">Returns summary rows</text>
    <text x="496" y="190" font-size="9" class="fill-muted">1 request · summary fields and activity_count</text>
  </g>
</svg>
:::

The snapshot requests ran concurrently rather than sequentially.

However, each request still crossed the database API boundary and transferred its associated snapshot content.

This is an N+1-style access pattern: loading a collection introduces additional requests whose number grows with that collection.

Parallelizing those requests addresses scheduling. It does not remove the individual operations.

## Design a read model for the dashboard

The planner and the dashboard need different representations of the same underlying data.

The planner needs the complete itinerary because users interact with its days and activities.

The dashboard needs a smaller set of fields describing each trip.

| Data                        | Planner   | Dashboard    |
| --------------------------- | --------- | ------------ |
| Plan metadata               | Required  | Required     |
| Destination coordinates     | Required  | Required     |
| Complete itinerary days     | Required  | Not required |
| Individual activity records | Required  | Not required |
| Activity count              | Derivable | Required     |

Instead of reconstructing the planner's data model for each dashboard entry, I introduced `get_user_plan_summaries`, a PostgreSQL function dedicated to the dashboard's read requirements.

The page now calls `PlanService.getUserDashboard()`. The service receives summary rows once and derives both trip cards and map destinations from them.

The resulting loading pattern is:

```text
One summary RPC
  → Identify accessible plans
  → Read plan metadata and snapshots
  → Calculate activity counts in PostgreSQL
  → Return summary rows
  → Build cards and map destinations
```

The read model is a query over existing data.

It does not introduce a separate summary table, materialized view, or background synchronization process.

A dedicated read model does not require a separate database or a complete CQRS architecture. It can be a query designed around a specific consumer's requirements.

## Implement the read model with a PostgreSQL function

The [database migration](https://github.com/andre-lmarinho/turistar/blob/6c045f98bcd3ecc685358bc52b13ba22c47f93c3/supabase/migrations/20260912015840_dashboard_read_model.sql) defines the summary function.

It first identifies the plans the authenticated caller owns or belongs to:

```sql
with user_plan_ids as (
  select p.id
  from public.plans p
  where p.user_id = (select auth.uid())

  union

  select pm.plan_id
  from public.plan_members pm
  where pm.user_id = (select auth.uid())
)
```

Using `UNION` prevents a plan from appearing twice when the user qualifies through both ownership and membership.

The query then joins those IDs to the plan metadata and stored snapshots:

```sql
from public.plans p
join user_plan_ids accessible
  on accessible.id = p.id
left join public.plan_snapshots ps
  on ps.plan_id = p.id
```

The left join allows a plan to remain in the result even if it does not have a stored snapshot.

Instead of returning the snapshot's complete `state`, the function calculates the activity count within PostgreSQL.

### Count nested JSONB activities without transferring the document

The itinerary snapshot stores days and their activities as JSONB.

The following expression comes from the implemented SQL function:

```sql
coalesce((
  select sum(
    case
      when jsonb_typeof(day->'activities') = 'array'
      then jsonb_array_length(day->'activities')
      else 0
    end
  )
  from jsonb_array_elements(
    case
      when jsonb_typeof(ps.state->'days') = 'array'
      then ps.state->'days'
      else '[]'::jsonb
    end
  ) as day
), 0)::bigint
```

The expression expands the array of itinerary days and sums the length of each day's activity array.

The type checks provide defined behavior for incomplete or unexpected snapshot structures:

| Snapshot condition              | Count behavior    |
| ------------------------------- | ----------------- |
| Valid activity arrays           | Sum their lengths |
| Missing or non-array activities | Zero for that day |
| Missing or non-array days       | Zero              |
| Missing snapshot                | Zero              |

These checks handle the expected JSON structures without assuming that every stored value contains a valid array.

They do not constitute complete validation of the itinerary schema.

The application receives `activity_count` alongside the plan's display fields. It no longer needs the complete snapshot to reproduce that traversal.

PostgreSQL still processes the relevant JSONB content. Returning a summary reduces request overhead and transferred data, but it does not make the underlying database work independent of itinerary size.

See the [PostgreSQL JSON functions documentation](https://www.postgresql.org/docs/current/functions-json.html) for `jsonb_array_elements`, `jsonb_array_length`, and `jsonb_typeof`.

## Preserve Row-Level Security when exposing a Supabase RPC

Combining several requests into one database function must not weaken their authorization boundaries.

The historical function is declared with:

```sql
language sql
stable
security invoker
set search_path = ''
```

Its execution privileges are restricted explicitly:

```sql
revoke all on function
  public.get_user_plan_summaries()
from public, anon;

grant execute on function
  public.get_user_plan_summaries()
to authenticated;
```

Because the function uses `SECURITY INVOKER`, its queries execute under the caller's database privileges and applicable Row-Level Security policies.

The function also derives the accessible plan IDs from `auth.uid()` rather than accepting an arbitrary user ID from the client.

The explicit ownership and membership conditions define the intended result set. Row-Level Security remains a separate enforcement boundary.

The empty `search_path` and qualified table names make the referenced database objects explicit.

The optimization changes how the application retrieves accessible plans. It does not require privileged access that bypasses the caller's existing policies.

See the Supabase documentation on [database functions](https://supabase.com/docs/guides/database/functions) and [Row-Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security).

## One read model can serve consumers with different limits

The dashboard has two consumers of the summary data: trip cards and the destination map.

At this revision, the cards display the latest 50 plans. The map needs the complete destination history.

Adding `LIMIT 50` to their shared SQL query would reduce the result size, but it would also remove older destinations from the map.

The function therefore returns accessible summary rows ordered by their last update time, with the plan ID as a tie-breaker:

```sql
order by coalesce(ps.updated_at, p.created_at) desc,
         p.id;
```

The [service implementation](https://github.com/andre-lmarinho/turistar/blob/6c045f98bcd3ecc685358bc52b13ba22c47f93c3/src/features/plan/services/PlanService.ts) applies the card limit separately:

```ts
const summaries = await this.repo.fetchUserPlanSummaries();

const plans = summaries.slice(0, 50).map(/* card mapping */);

const destinations = summaries.flatMap(/* destination mapping */);

return { plans, destinations };
```

This abbreviated excerpt illustrates the service's mapping boundary.

A plan without a destination can still produce a card without producing an empty map entry. The service also preserves coordinates and activity counts with a value of zero.

The resulting behavior is:

| Dashboard consumer | Data scope                                          |
| ------------------ | --------------------------------------------------- |
| Trip cards         | Latest 50 accessible plans                          |
| Destination map    | All returned plans with a nonempty destination name |

The database query provides a common read model, while the service applies the presentation requirements of each consumer.

The previous `get_user_planners` RPC remained available during rollout so older application instances could continue using it.

## Benchmark: per-destination snapshots vs. one summary RPC

The controlled comparison used the same workload for both loading paths.

| Benchmark condition        |                       Value |
| -------------------------- | --------------------------: |
| Plans                      |                          50 |
| Activities per plan        |                          40 |
| Total activities           |                       2,000 |
| Added database API latency |                       30 ms |
| Measurement boundary       | HTTP request to parsed JSON |

The recorded median timings were:

| Loading strategy                 |    Median |
| -------------------------------- | --------: |
| Per-destination snapshot loading | 129.10 ms |
| PostgreSQL summary RPC           |  39.03 ms |

:::benchmark{label="Benchmark / Turistar" before="129.10 ms" after="39.03 ms" before-label="Snapshot requests" after-label="Summary RPC" note="Median dashboard data loading · 50 plans × 40 activities · 30 ms added API latency · 69.77% reduction · HTTP request to parsed JSON"}
:::

The relative reduction was 69.77%:

```text
(129.10 - 39.03) / 129.10 × 100 = 69.77%
```

Both paths use the same modeled data and added API latency.

The original snapshot requests already ran in parallel. The result should not be interpreted as the elimination of dozens of sequential network round trips.

The change combines several effects: fewer database API requests, less snapshot content transferred to the application, and removal of application-side snapshot traversal for the activity count.

The measurement does not isolate the contribution of each effect.

I also observed a reduction of approximately 70% in dashboard data loading in production. I did not retain the absolute production timings, raw traces, or sampling protocol.

The precise millisecond values belong only to the controlled benchmark.

Neither observation establishes an equivalent improvement in browser LCP, login time, database CPU consumption, or complete page rendering.

## Test that the smaller read model preserves behavior

The [repository tests](https://github.com/andre-lmarinho/turistar/blob/6c045f98bcd3ecc685358bc52b13ba22c47f93c3/src/features/plan/repositories/PlanRepository.test.ts) check the summary RPC call and error handling.

The [service tests](https://github.com/andre-lmarinho/turistar/blob/6c045f98bcd3ecc685358bc52b13ba22c47f93c3/src/features/plan/services/PlanService.test.ts) include a regression scenario with 55 summary rows.

The relevant assertions check that only the latest 50 rows become cards, while all 55 remain available as map destinations:

```ts
expect(result.plans.map((p) => p.id)).toEqual(
  rows.slice(0, 50).map((p) => p.id),
);

expect(result.destinations).toHaveLength(55);
expect(fetchUserPlanSummaries).toHaveBeenCalledOnce();
```

Other service tests cover empty results, plans without destinations, zero coordinates, dates, authentication, and error propagation.

These tests protect the service's mapping and query-orchestration contract.

They do not, by themselves, establish the correctness of PostgreSQL's Row-Level Security policies or the JSONB activity-count expression.

Those behaviors require database-level tests against the actual schema and authenticated roles.

A smaller response would not be an improvement if it lost shared plans, returned incorrect activity counts, or truncated the travel history.

## When should an application introduce a dedicated read model?

A query-specific read model is useful when several interface elements depend on a smaller representation of more complex domain data.

| Approach                   | Appropriate conditions                                        |
| -------------------------- | ------------------------------------------------------------- |
| Parallel entity requests   | Independent requests with limited fan-out                     |
| Dedicated SQL query or RPC | Several related fields or aggregates needed by one interface  |
| Materialized view          | Repeated expensive reads where refresh behavior is acceptable |
| Persisted summary table    | Frequent reads that justify additional write-side maintenance |

Turistar uses the second approach. The dashboard summary is calculated from existing data when requested.

The query still scales with the accessible plan history and the relevant snapshot content. Returning all map destinations also means the result is not bounded by the 50-card limit.

If that history becomes large enough to create another bottleneck, separate query scopes, pagination, or persisted summaries may become worth evaluating.

The current implementation does not introduce that additional complexity.

I used a related database-side optimization in LawFlow, where [moving revenue aggregation from Node.js to PostgreSQL](/posts/postgres-dashboard-revenue-aggregation) reduced the amount of proposal data transferred to the application.

In Turistar, the primary decision was to stop loading complete planner representations for a dashboard that only needed summaries.

The dedicated read model removed per-destination snapshot requests while preserving the existing authorization and presentation requirements.

The result was a loading path better aligned with the interface it serves.
