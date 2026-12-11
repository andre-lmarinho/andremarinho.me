---
title: "PostgreSQL vs. Application-Side Aggregation: A Dashboard Performance Case Study"
description: How moving revenue aggregation from Node.js to PostgreSQL reduced dashboard payload from 1–3 MB to under 1 KB, with SQL examples, JSONB migration, time zone handling, and tenant authorization.
date: 2026-11-12
tags: PostgreSQL, SQL, Node.js, Performance, Dashboards
project: lawflow
---

When a dashboard needs totals, counts, or time-series data, fetching every underlying record and aggregating it in the application can become expensive.

The database must read the records, serialize them, and transfer them across the network. The application must then parse the response and calculate the values that the interface actually needs.

I encountered this problem in [LawFlow](/projects/lawflow), a multi-tenant CRM built with PostgreSQL, Supabase, and TypeScript.

I moved revenue aggregation from Node.js into PostgreSQL and extracted a frequently queried acceptance timestamp from JSONB into a typed column.

In an isolated comparison with approximately 1,000 seeded accepted proposals, the results were:

| Metric                         | Application-side aggregation | PostgreSQL aggregation |
| ------------------------------ | ---------------------------: | ---------------------: |
| Database-to-Node payload       |                      ~1–3 MB |                  <1 KB |
| `dashboard.get` execution time |                ~600–1,500 ms |              ~50–80 ms |
| tRPC handler                   |                    212 lines |               10 lines |

With approximately 50 proposals, the recorded performance difference was negligible.

The benefit emerged as the proposal history grew. The application needed summary values, but its original query transferred the documents used to calculate them.

## Why application-side aggregation becomes expensive

The original dashboard handler selected the `value` and `acceptance_data` fields from accepted proposals.

The `acceptance_data` field contained JSONB documents, including the timestamp used to determine when a proposal was accepted.

The application extracted those timestamps, filtered the records, calculated revenue totals, and traversed the proposal history to build a six-month series.

The original processing path is shown in the figure below.

The six-month calculation traversed the proposal history for each reporting month.

For a fixed six-month window, that processing still grows linearly with the number of proposals. The problem was not quadratic complexity. It was repeated traversal combined with the cost of transferring and parsing historical documents.

The interface did not need the underlying acceptance documents. It needed the revenue totals derived from them.

Moving the aggregation into PostgreSQL changed the data boundary.

:::figure{label="FIG. 01" meta="LAWFLOW / DATA BOUNDARY" caption="The application-side path moves every accepted proposal across the network. The PostgreSQL path moves only the summary, while the database still reads the same records." width="full"}
<svg viewBox="0 0 660 300" role="img" aria-labelledby="fig-revenue-boundary">
  <title id="fig-revenue-boundary">Before, PostgreSQL reads accepted proposals, transfers the records to Node.js, which parses them, extracts acceptance dates and calculates totals. After, PostgreSQL reads the same records and calculates the aggregates, so only a summary under one kilobyte crosses to Node.js.</title>
  <defs>
    <marker id="fig-revenue-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0 L8 4 L0 8" fill="none" stroke-width="1.5" class="stroke-faint"/>
    </marker>
    <marker id="fig-revenue-arrow-accent" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0 L8 4 L0 8" fill="none" stroke-width="1.5" class="stroke-accent"/>
    </marker>
  </defs>
  <g class="font-body" text-anchor="middle">
    <rect x="4" y="4" width="652" height="132" rx="6" fill="none" stroke-dasharray="4 4" class="stroke-border"/>
    <text x="16" y="24" font-size="10" text-anchor="start" class="fill-muted">Application-side aggregation · ~1–3 MB cross the network</text>
    <g class="fill-surface-2 stroke-border">
      <rect x="16" y="50" width="112" height="46" rx="4"/>
      <rect x="164" y="50" width="136" height="46" rx="4"/>
      <rect x="336" y="50" width="136" height="46" rx="4"/>
      <rect x="508" y="50" width="136" height="46" rx="4"/>
    </g>
    <g font-size="9.5" class="fill-foreground">
      <text x="72" y="77">PostgreSQL</text>
      <text x="72" y="89" font-size="8.5" class="fill-muted">reads records</text>
      <text x="232" y="77">Transfer records</text>
      <text x="232" y="89" font-size="8.5" class="fill-muted">to Node.js</text>
      <text x="404" y="77">Parse JSONB</text>
      <text x="404" y="89" font-size="8.5" class="fill-muted">extract dates</text>
      <text x="576" y="77">Sum in JS</text>
      <text x="576" y="89" font-size="8.5" class="fill-muted">per period</text>
    </g>
    <g fill="none" marker-end="url(#fig-revenue-arrow)" class="stroke-faint">
      <path d="M128 73 H164"/>
      <path d="M300 73 H336"/>
      <path d="M472 73 H508"/>
    </g>

    <rect x="4" y="152" width="652" height="144" rx="6" fill="none" stroke-dasharray="4 4" class="stroke-accent"/>
    <text x="16" y="172" font-size="10" text-anchor="start" class="fill-accent">PostgreSQL aggregation · under 1 KB crosses the network</text>
    <g class="fill-surface-2 stroke-border">
      <rect x="16" y="196" width="200" height="46" rx="4"/>
      <rect x="236" y="196" width="188" height="46" rx="4" class="fill-accent/7 stroke-accent"/>
      <rect x="444" y="196" width="200" height="46" rx="4"/>
    </g>
    <g font-size="9.5" class="fill-foreground">
      <text x="116" y="223">PostgreSQL reads and</text>
      <text x="116" y="235">aggregates in place</text>
      <text x="330" y="223" class="fill-accent">Summary values</text>
      <text x="330" y="235" font-size="8.5" class="font-mono fill-muted">revenue_year, revenue_month</text>
      <text x="544" y="223">Response</text>
      <text x="544" y="235" font-size="8.5" class="fill-muted">to the dashboard</text>
    </g>
    <g fill="none" marker-end="url(#fig-revenue-arrow-accent)" class="stroke-accent">
      <path d="M216 219 H236"/>
      <path d="M424 219 H444"/>
    </g>
    <text x="330" y="270" font-size="9" class="fill-muted">The same records are read. Only the aggregates leave the database.</text>
  </g>
</svg>
:::

PostgreSQL still reads the relevant proposal records. The optimization removes the need to transfer those records to Node.js for aggregation.

## Extract frequently queried timestamps from JSONB

JSONB is useful for storing structured data that does not always fit a fixed relational schema.

However, when a particular field becomes central to filtering, ordering, indexing, or reporting, a typed column can provide a clearer query contract.

In LawFlow, the acceptance timestamp was embedded in `acceptance_data`. Extracting it through PostgREST also introduced behavior that varied between versions.

I added an `accepted_at` column and backfilled the existing records.

This is the general shape of such a schema change, using a timestamp with time zone:

```sql
ALTER TABLE proposals
ADD COLUMN accepted_at timestamptz;
```

This example illustrates the column design rather than reproducing the historical migration.

A typed column makes the acceptance instant available without requiring every reporting query to extract and cast a JSON value.

It also creates the opportunity to index that field independently of the rest of the JSONB document.

That does not mean the complete acceptance document needs to become relational columns. Other acceptance fields remain in JSONB in LawFlow.

The change targets the field required by the reporting workload.

### Account for incomplete backfills and concurrent writes

Adding a column does not guarantee that every existing row immediately contains a valid value.

A migration may need to account for historical records, application instances running older write paths, and records created while a backfill is in progress.

The LawFlow revenue function therefore used `accepted_at` as its primary timestamp, with a guarded fallback to the value stored in `acceptance_data`.

The historical guard checked whether the JSON timestamp began with a timestamp-shaped prefix before attempting the cast.

That check reduces some invalid inputs, but it does not prove that every matching string represents a valid timestamp. Invalid calendar dates or malformed values can still require additional handling.

For a similar migration, useful regression checks would include:

- Records with a populated typed timestamp.
- Historical records that require the JSONB fallback.
- Missing acceptance timestamps.
- Malformed JSON timestamp values.
- Records written during the migration.

These are suggested validation scenarios, not additional tests reported as part of the original LawFlow implementation.

The fallback also has a performance cost. Until the typed column is consistently populated, the query may still need to inspect and convert JSONB values.

## Aggregate multiple revenue periods with SQL FILTER

A dashboard commonly needs several totals over the same underlying records.

PostgreSQL supports filtering the input to individual aggregate functions through the `FILTER` clause.

The central part of LawFlow's historical revenue calculation follows this structure:

```sql
coalesce(sum(value) filter (
  where date_part('year', accepted_local) = report_year
), 0) as revenue_year,

coalesce(sum(value) filter (
  where date_part('year', accepted_local) = report_year
    and date_part('month', accepted_local) = report_month
), 0) as revenue_month
```

The function computes `accepted_local` and the reporting period before applying these expressions.

Each aggregate receives only the rows that match its filter.

`COALESCE` converts a null aggregate result into a numeric zero when no matching records exist.

This lets a query return several summary values without transferring every accepted proposal to the application.

PostgreSQL documents this behavior in its [aggregate expression reference](https://www.postgresql.org/docs/current/sql-expressions.html#SYNTAX-AGGREGATES).

### Build monthly revenue series in PostgreSQL

The same principle applies to time-series data.

The following illustrative query groups accepted proposal values by calendar month. It assumes that `accepted_at` is a populated `timestamptz` column and that the acceptance filter has already been represented by that column.

```sql
SELECT
  date_trunc(
    'month',
    accepted_at AT TIME ZONE 'America/Sao_Paulo'
  )::date AS month,
  sum(value) AS revenue
FROM proposals
WHERE workspace_id = $1
  AND accepted_at IS NOT NULL
GROUP BY 1
ORDER BY 1;
```

This example demonstrates monthly aggregation. It is not a replacement for the complete `dashboard_revenue` function.

An actual dashboard query would also need to apply its acceptance rules, reporting interval, and authorization requirements.

The query returns one row per populated month rather than one row per accepted proposal.

If the interface requires months without revenue to appear as zero, the application can fill those gaps explicitly. Another option is to generate the expected calendar periods in SQL and left join the aggregated results.

The appropriate response shape depends on the dashboard's reporting contract.

## Store an instant and report it in the business time zone

A monthly revenue total depends on the time zone used to determine calendar boundaries.

Consider a proposal accepted at:

```text
2026-07-01 01:30:00 UTC
```

In São Paulo, that instant corresponds to:

```text
2026-06-30 22:30:00
```

A report based on UTC assigns the proposal to July. A report based on `America/Sao_Paulo` assigns it to June.

Neither interpretation is inherently incorrect. The reporting requirement determines which one is appropriate.

:::comparison{label="Same instant, two calendars" left-title="UTC report" left="2026-07-01 01:30 UTC falls in July." right-title="São Paulo report" right="The same instant is 2026-06-30 22:30 locally, so it falls in June."}
:::

The LawFlow revenue function converts acceptance timestamps to `America/Sao_Paulo` before calculating the calendar periods.

PostgreSQL can express that conversion using `AT TIME ZONE`. For a timestamp with time zone, the following expression returns its corresponding local calendar time:

```sql
SELECT
  timestamptz '2026-07-01 01:30:00+00'
    AT TIME ZONE 'America/Sao_Paulo';
```

The example returns June 30 at 22:30.

The stored acceptance instant and the business calendar used to classify it are separate decisions.

When calculating monthly or yearly aggregates, use an explicit reporting time zone rather than relying on the database session's default.

Tests around month boundaries, year boundaries, and historical time zone transitions are particularly useful for reporting logic.

## Consider date ranges and index usage

Applying a function such as `date_part()` directly to a timestamp is convenient for classification. It does not automatically provide an efficient index range condition.

For a bounded reporting query, an alternative is to calculate the beginning and end of the reporting period and compare the stored timestamp against those boundaries.

For example, a June 2026 report in São Paulo could use the following predicate:

```sql
WHERE accepted_at >= (
  timestamp '2026-06-01 00:00:00'
    AT TIME ZONE 'America/Sao_Paulo'
)
AND accepted_at < (
  timestamp '2026-07-01 00:00:00'
    AT TIME ZONE 'America/Sao_Paulo'
)
```

The inclusive start and exclusive end avoid counting the same boundary instant in two adjacent periods.

A candidate index for a tenant-scoped reporting query could have this structure:

```sql
CREATE INDEX proposals_workspace_accepted_at_idx
ON proposals (workspace_id, accepted_at);
```

This is an alternative to evaluate, not an index confirmed or benchmarked in the historical LawFlow implementation.

The leading workspace column supports the equality filter. The acceptance timestamp supports the reporting interval.

The benefit depends on the query's selectivity, other filters, existing indexes, and the size of the proposal history.

A query that calculates totals across most of a tenant's records may still benefit from a sequential scan. An aggregate function does not eliminate the work of reading its input rows.

The legacy JSONB fallback can also complicate index usage if the query must derive an acceptance timestamp from either of two sources.

I would evaluate these alternatives with `EXPLAIN (ANALYZE, BUFFERS)` rather than infer database execution improvements from the reduced network payload.

## Expose the aggregate through a Supabase RPC

The LawFlow implementation exposes the revenue calculation through a PostgreSQL function named `dashboard_revenue`.

The repository calls that function and receives the calculated values.

The resulting architecture separates the responsibilities:

| Layer                   | Responsibility                                        |
| ----------------------- | ----------------------------------------------------- |
| tRPC handler            | Handle the request and invoke the application service |
| Dashboard service       | Coordinate the dashboard result                       |
| Repository              | Execute the database operation and map its result     |
| PostgreSQL function     | Calculate revenue aggregates                          |
| Pure date-range library | Handle application reporting-period calculations      |

The handler decreased from 212 lines to 10 lines in the implementation diff.

That reduction is not a runtime performance metric. It reflects the relocation of responsibilities from the transport layer into the database function, repository, service, and pure calculation library.

The total application logic did not disappear. It moved to boundaries that were more appropriate for their responsibilities.

The date-range logic also became independently testable without invoking the complete tRPC handler.

Supabase's [database functions documentation](https://supabase.com/docs/guides/database/functions) describes exposing PostgreSQL functions through RPC.

## Preserve tenant authorization when aggregating in PostgreSQL

Returning fewer fields does not make a query authorized.

Revenue totals can expose sensitive information even when the response contains no individual proposal documents.

The historical LawFlow function receives a workspace ID, filters proposals by that ID, and runs with `SECURITY DEFINER`. Its execution permission is restricted to `service_role`.

These details are important in a multi-tenant application.

A `SECURITY DEFINER` function executes with the privileges of its owner. Supabase's service role also has privileges that bypass Row-Level Security.

The server must therefore establish that the authenticated caller may access the requested workspace before invoking the privileged operation.

A workspace ID supplied by the browser does not provide that authorization.

The intended boundary is:

```text
Authenticated request
  → Verify workspace access
  → Resolve authorized workspace ID
  → Invoke restricted database function
  → Return aggregates for that workspace
```

For a similar implementation, I would verify that:

- Unauthorized users cannot retrieve another workspace's totals.
- Anonymous and ordinary authenticated roles cannot execute a restricted function.
- Execution privileges match the intended calling roles.
- Privileged credentials remain on the server.
- The function uses a safe `search_path` and appropriately qualified database objects.

The `SECURITY DEFINER` choice is not a requirement for database-side aggregation. A `SECURITY INVOKER` function may be more appropriate when the caller's database permissions and RLS policies already provide the necessary access control.

See the Supabase documentation on [database functions](https://supabase.com/docs/guides/database/functions) and [Row-Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security).

The authorization behavior must be evaluated independently of the performance improvement.

## PostgreSQL aggregation vs. caching in Node.js

Caching the dashboard result was another possible approach.

A cache could avoid repeating the application-side calculation on subsequent requests, but it would retain the underlying expensive operation whenever a cache miss occurred.

It would also require an invalidation policy when proposals were accepted or changed.

For LawFlow, moving the aggregation to PostgreSQL addressed the underlying data-transfer problem without introducing another cache.

The approaches serve different purposes:

| Approach                     | Benefit                                   | Trade-off                                      |
| ---------------------------- | ----------------------------------------- | ---------------------------------------------- |
| Application-side aggregation | Flexible processing in application code   | Transfers and processes the underlying records |
| PostgreSQL aggregation       | Returns only the required summary values  | Couples reporting logic to the database        |
| Cached application result    | Avoids repeated calculation on cache hits | Requires expiration or invalidation rules      |
| Materialized summaries       | Can avoid repeated historical aggregation | Requires a refresh or update strategy          |

The LawFlow implementation uses database-side aggregation over the existing proposal data. It does not introduce a materialized view, precomputed revenue table, or background aggregation process.

Those approaches could become useful if repeatedly calculating the aggregates became a database bottleneck.

The original measurement did not establish a need for that additional infrastructure.

## Measure the boundary the optimization changes

I compared the two implementations in June 2026 using an isolated environment with approximately 1,000 seeded accepted proposals.

:::benchmark{label="Benchmark / LawFlow · payload" before="~1–3 MB" after="<1 KB" before-label="Application-side" after-label="PostgreSQL" note="Payload between PostgreSQL and Node.js · ~1,000 seeded accepted proposals · June 2026 · handler 212 → 10 lines"}
:::

:::benchmark{label="Benchmark / LawFlow · execution" before="~600–1,500 ms" after="~50–80 ms" before-label="Application-side" after-label="PostgreSQL" note="dashboard.get execution · ~1,000 seeded accepted proposals · June 2026 · operation-level timing, not isolated per stage"}
:::

The recorded payload reduction was approximately three orders of magnitude or more for the tested workload.

The original implementation transferred proposal values and acceptance documents. The new implementation returned summary values instead.

The operation-level timings also improved, but the measurement does not isolate the contribution of database execution, serialization, network transfer, JSON parsing, and application-side calculations.

With approximately 50 proposals, the performance difference was negligible. The optimization became valuable as the historical dataset grew.

These measurements do not establish production latency percentiles, browser LCP, database CPU savings, or an equivalent improvement for every workspace.

The handler's line count was verified from the implementation diff. Payload and operation time were measured separately.

## When should aggregation run in the database?

Database-side aggregation is worth evaluating when the application retrieves many records to produce a much smaller result and the database can express the calculation using its existing query operations.

Typical examples include:

- Revenue totals and financial dashboards.
- Monthly activity reports.
- Counts grouped by status or category.
- Summary cards derived from historical records.
- Tenant-specific reporting.

Application-side processing remains reasonable when datasets are small, the records are already needed for other purposes, or the calculation requires logic that is difficult to express and maintain in SQL.

The decision should account for more than database execution time. Network payload, serialization, application CPU work, query maintainability, and authorization boundaries can all affect the outcome.

:::decision{title="Aggregate in the database when the output is far smaller than the input."}
Revenue totals and monthly series qualify. A calculation that needs most of the document, or logic that SQL cannot express clearly, stays in the application.
:::

I used a related approach in Turistar, where [dashboard summaries replaced full itinerary snapshots](/posts/dashboard-summaries-instead-of-snapshots). That change reduced database API calls and avoided transferring itinerary documents merely to count activities.

In LawFlow, moving revenue aggregation into PostgreSQL reduced the amount of data transferred to Node.js while preserving the dashboard's reporting requirements.

The most useful optimization was not making the application process historical documents faster. It was recognizing that the application did not need those documents in the first place.

## References

- [PostgreSQL — Aggregate Expressions](https://www.postgresql.org/docs/current/sql-expressions.html#SYNTAX-AGGREGATES)
- [PostgreSQL — Aggregate Functions](https://www.postgresql.org/docs/current/functions-aggregate.html)
- [PostgreSQL — Date/Time Functions and Operators](https://www.postgresql.org/docs/current/functions-datetime.html)
- [PostgreSQL — JSON Types](https://www.postgresql.org/docs/current/datatype-json.html)
- [PostgreSQL — Multicolumn Indexes](https://www.postgresql.org/docs/current/indexes-multicolumn.html)
- [PostgreSQL — Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html)
- [Supabase — Database Functions](https://supabase.com/docs/guides/database/functions)
- [Supabase — Row-Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
