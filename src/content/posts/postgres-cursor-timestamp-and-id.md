---
title: "Cursor Pagination in Supabase and PostgreSQL: Handling Duplicate Timestamps"
description: Implement cursor pagination in Supabase with a composite timestamp and ID cursor, PostgreSQL indexes, stable ordering, and next-page detection without a total count.
date: 2026-07-23
tags: PostgreSQL, Supabase, Pagination, Performance, SQL
project: lawflow
---

Cursor pagination based on a timestamp alone can skip or repeat records when several rows share the same timestamp. A composite cursor containing the timestamp and a unique ID provides an unambiguous continuation boundary.

I encountered this problem while replacing offset pagination in the read-notification history of [LawFlow](/projects/lawflow), a multi-tenant CRM.

The interface needed to load older notifications rather than navigate to numbered pages. Each deeper offset request required PostgreSQL to compute and discard a larger prefix of the result.

I replaced the offset with a cursor containing `sent_at` and `id`. In a comparison using approximately 50,000 seeded notifications, the cursor query kept the cost of the fiftieth page close to that of the first.

The change anticipated growth in notification history. At the product's actual data volume, the two approaches did not produce a noticeable difference in user-facing performance.

## Offset pagination vs. keyset pagination

Offset pagination identifies a position by the number of rows to skip:

```sql
SELECT id, sent_at, title
FROM notifications
WHERE workspace_id = $1
  AND user_id = $2
  AND read = true
ORDER BY sent_at DESC, id DESC
LIMIT 20 OFFSET 980;
```

For a page size of 20, this retrieves the fiftieth page. PostgreSQL must still compute the preceding 980 matching rows before returning the requested records.

An appropriate index can make that work cheaper, but it does not eliminate the skipped prefix.

Keyset pagination identifies a position using values from the last returned row. The query asks for records that follow that boundary in the defined ordering.

| Property                            | Offset pagination             | Keyset pagination                                 |
| ----------------------------------- | ----------------------------- | ------------------------------------------------- |
| Continuation                        | Number of rows to skip        | Values from the last returned row                 |
| Deep-page cost                      | Grows with the skipped prefix | Depends on the cursor predicate and access path   |
| Direct page-number navigation       | Supported                     | Not directly supported                            |
| Inserts before the current position | Can shift subsequent pages    | Do not shift a fixed cursor boundary              |
| Ordering requirement                | Deterministic ordering        | Deterministic ordering and matching cursor fields |

Cursor pagination describes how the client represents its continuation position. Keyset pagination is the database query strategy used to continue from that position.

For a notification history with a Load more control, keyset pagination fits the interaction without requiring an exact total count or direct page-number navigation.

## Why a timestamp alone is not a safe cursor

Notifications can share the same `sent_at` value, especially when several records are generated in one batch.

Consider the following illustrative records, ordered by timestamp and ID. Integer IDs make the example easier to read; LawFlow uses UUIDs.

With a page size of two, the first page ends at ID `104`, with a timestamp of `14:01:00`.

:::figure{label="FIG. 01" meta="LAWFLOW / CURSOR BOUNDARY" caption="A timestamp-only cursor resumes after 14:01:00 and skips the two records that share that timestamp but were not yet displayed."}
<svg viewBox="0 0 360 250" role="img" aria-labelledby="fig-cursor-boundary">
  <title id="fig-cursor-boundary">Five notifications ordered by timestamp, then ID. Page 1 shows IDs 105 and 104. A timestamp-only cursor after 14:01:00 skips IDs 103 and 102, which share that timestamp and were never displayed.</title>
  <g class="font-body">
    <text x="16" y="24" font-size="9.5" class="fill-muted">Ordered by sent_at, then id</text>
    <g class="fill-surface-2 stroke-border">
      <rect x="16" y="40" width="328" height="28" rx="3"/>
      <rect x="16" y="72" width="328" height="28" rx="3"/>
      <rect x="16" y="104" width="328" height="28" rx="3" class="stroke-warning"/>
      <rect x="16" y="136" width="328" height="28" rx="3" class="stroke-warning"/>
      <rect x="16" y="168" width="328" height="28" rx="3"/>
    </g>
    <g font-size="10" class="font-mono fill-foreground">
      <text x="32" y="58">105</text>
      <text x="32" y="90">104</text>
      <text x="32" y="122">103</text>
      <text x="32" y="154">102</text>
      <text x="32" y="186">101</text>
    </g>
    <g font-size="10" class="font-mono fill-muted">
      <text x="110" y="58">14:02:00</text>
      <text x="110" y="90">14:01:00</text>
      <text x="110" y="122">14:01:00</text>
      <text x="110" y="154">14:01:00</text>
      <text x="110" y="186">14:00:00</text>
      <text x="300" y="58" text-anchor="end">page 1</text>
      <text x="300" y="90" text-anchor="end">page 1</text>
      <text x="300" y="122" text-anchor="end">page 2</text>
      <text x="300" y="154" text-anchor="end">page 2</text>
      <text x="300" y="186" text-anchor="end">page 3</text>
    </g>
    <path d="M16 102 H344" fill="none" stroke-dasharray="4 3" class="stroke-accent"/>
    <text x="16" y="222" font-size="9.5" class="fill-warning">Skipped by the timestamp-only query: 103 and 102</text>
    <text x="16" y="240" font-size="9" class="fill-accent">Dashed line: composite cursor after id 104.</text>
  </g>
</svg>
:::

If the next-page query uses only the timestamp:

```sql
WHERE sent_at < '14:01:00'
```

It skips IDs `103` and `102`, even though neither has been displayed.

Changing the comparison to `<=` does not solve the problem. It allows previously returned rows with the same timestamp to appear again.

Increasing timestamp precision may reduce the frequency of collisions, but it does not guarantee uniqueness.

The ordering needs a unique tie-breaker:

```sql
ORDER BY sent_at DESC, id DESC
```

The timestamp defines the chronological order. The ID determines the order of records sharing that timestamp.

The ID does not need to encode creation time. It only needs to provide a unique and consistently ordered value within the query.

## Implement a composite cursor in PostgreSQL

The cursor contains both values from the last returned record:

```ts
type NotificationCursor = {
  sentAt: string;
  id: string;
};
```

For descending chronological order, the next page contains records with either an older timestamp or an equal timestamp and a smaller ID.

The following SQL represents the pagination condition used in LawFlow:

```sql
SELECT id, sent_at, title
FROM notifications
WHERE workspace_id = $1
  AND user_id = $2
  AND read = true
  AND (
    sent_at < $3
    OR (sent_at = $3 AND id < $4)
  )
ORDER BY sent_at DESC, id DESC
LIMIT $5;
```

Here, `$3` and `$4` contain the timestamp and ID of the last displayed notification. The limit is the requested page size plus one.

The first page uses the same query without the cursor predicate.

Both branches use a strict comparison, so the boundary record itself is excluded.

In the previous example, the next-page predicate continues after ID `104`:

```sql
WHERE sent_at < '14:01:00'
   OR (sent_at = '14:01:00' AND id < 104)
```

It returns the remaining records with the same timestamp before moving further back in the history.

### PostgreSQL row comparisons provide a shorter equivalent

When both ordering columns are descending and non-null, PostgreSQL can express the same condition using a row comparison:

```sql
AND (sent_at, id) < ($3, $4)
```

PostgreSQL compares the fields from left to right. It compares `id` when the timestamps are equal.

For these inputs, the row comparison is logically equivalent to:

```sql
sent_at < $3
OR (sent_at = $3 AND id < $4)
```

A row comparison can also provide a useful range condition for a matching composite B-tree index. The actual query plan still depends on the filters, indexes, and data distribution.

The comparison direction must agree with the sort direction. For ascending order on both fields, the continuation uses `>` instead of `<`.

Mixed sort directions require a different predicate. Nullable ordering columns also need explicit handling because SQL comparisons involving null can produce an unknown result.

LawFlow uses the expanded condition rather than the row-comparison syntax. PostgreSQL documents the underlying behavior in its [row constructor comparison reference](https://www.postgresql.org/docs/current/functions-comparisons.html).

## Implement cursor pagination with the Supabase JavaScript client

The Supabase repository expresses the continuation predicate using `.or()` with a nested `and()` condition.

The following simplified example shows the query construction:

```ts
let query = db
  .from("notifications")
  .select("id, sent_at, title")
  .eq("workspace_id", workspaceId)
  .eq("user_id", userId)
  .eq("read", true)
  .order("sent_at", { ascending: false })
  .order("id", { ascending: false })
  .limit(pageSize + 1);

if (cursor) {
  query = query.or(
    `sent_at.lt.${cursor.sentAt},` +
      `and(sent_at.eq.${cursor.sentAt},id.lt.${cursor.id})`,
  );
}

const { data, error } = await query;

if (error) {
  throw new Error(error.message);
}
```

This produces the same logical continuation condition as the expanded SQL predicate.

Supabase's `.or()` method accepts raw PostgREST filter syntax. The cursor values therefore require validation before interpolation.

In LawFlow, the API validates the timestamp and UUID before they reach the repository.

The cursor timestamp is also preserved in the format returned by the server. Converting it unnecessarily through a JavaScript `Date` can discard fractional-second precision that PostgreSQL retains.

That matters when the stored timestamp contains greater precision than JavaScript's millisecond resolution. A changed cursor value can move the continuation boundary.

### Keep authorization independent of the cursor

Every page retains its workspace, recipient, and read-status filters.

A cursor identifies a position within a query. It does not establish that the caller can access that query's records.

The workspace and recipient must come from the authorized server context or an equivalent authorization mechanism.

Validating the cursor as a timestamp and UUID does not validate ownership of a notification or permission to access another workspace.

The first and subsequent pages must enforce the same authorization boundary.

## Detect the next page with LIMIT + 1

The notification history only needs to know whether more records remain.

For a page size of 20, the repository requests 21 rows. If the query returns the extra row, another page existed when the query ran.

A simplified representation of this response handling is:

```ts
const rows = data ?? [];
const hasMore = rows.length > pageSize;

const items = rows.slice(0, pageSize);
const last = items.at(-1);

const nextCursor =
  hasMore && last
    ? {
        sentAt: last.sent_at,
        id: last.id,
      }
    : null;
```

The next cursor comes from the last returned row, not the extra row used to detect another page.

For example:

| Requested page size | Database returns | Displayed rows | hasMore |
| ------------------: | ---------------: | -------------: | ------- |
|                  20 |               21 |             20 | true    |
|                  20 |               20 |             20 | false   |
|                  20 |                8 |              8 | false   |
|                  20 |                0 |              0 | false   |

If the client used row 21 as its cursor, the next query would exclude a notification that had never been displayed.

Fetching one extra row avoids a separate exact-count request for the Load more control.

The page response does not provide the total number of notifications. That is a deliberate trade-off based on the interface's requirements.

## Choose PostgreSQL indexes that support the cursor and filters

Changing the continuation predicate is only part of the optimization. PostgreSQL still needs an efficient access path for finding the next matching records.

The LawFlow schema had two relevant B-tree index definitions:

```sql
-- Existing access path
(workspace_id, user_id, sent_at DESC)

-- Added by the pagination migration
(sent_at DESC, id DESC)
```

The first begins with the workspace and recipient filters but does not contain the ID tie-breaker.

The second matches the complete pagination ordering but does not begin with the workspace or recipient filters.

Neither index includes all the query's filters and the complete ordering.

PostgreSQL may therefore need to filter rows, perform additional sorting, or choose another plan. The cost depends on factors such as tenant distribution, timestamp collisions, and the proportion of read notifications.

### Evaluate a composite index for the complete query

An index aligned more closely with the notification-history query could have this structure:

```sql
CREATE INDEX notifications_read_history_idx
ON notifications (
  workspace_id,
  user_id,
  sent_at DESC,
  id DESC
)
WHERE read = true;
```

This is a candidate index for evaluation, not an index introduced or benchmarked in the original LawFlow implementation.

The leading columns correspond to the equality filters. The remaining columns match the continuation ordering. The partial predicate restricts the index to read notifications.

This alternative could be useful if the read-history query is frequent and the predicate provides a useful index scope.

A non-partial alternative could include `read` among the leading equality columns:

```sql
CREATE INDEX notifications_history_idx
ON notifications (
  workspace_id,
  user_id,
  read,
  sent_at DESC,
  id DESC
);
```

The better choice depends on the other queries that use the table, the distribution of notification states, and the cost of maintaining the additional index.

Marking a notification as read can also change its membership in a partial index.

I would compare these alternatives using the actual query plan before adding another index to the application.

:::decision{title="Choose the index from the query plan."}
Filters and ordering identify the candidate indexes. The plan shows whether one of them helps.
:::

An index that supports pagination does not necessarily provide an index-only scan. Retrieving fields such as `title` may still require access to the table.

PostgreSQL's documentation on [multicolumn indexes](https://www.postgresql.org/docs/current/indexes-multicolumn.html) and [indexes and ordering](https://www.postgresql.org/docs/current/indexes-ordering.html) explains the relevant access-path behavior.

## Comparing offset and cursor pagination with 50,000 notifications

In June 2026, I compared the offset and cursor versions using `EXPLAIN ANALYZE` against a seeded history of approximately 50,000 notifications.

The comparison examined the first and fiftieth pages.

| Query strategy    | First page                          | Fiftieth page                                                                     |
| ----------------- | ----------------------------------- | --------------------------------------------------------------------------------- |
| Offset pagination | No preceding page prefix to discard | Additional work to compute and discard the preceding rows                         |
| Cursor pagination | Initial ordered query               | Continuation from the previous cursor, with observed cost close to the first page |

The recorded comparison supported removing the offset-driven degradation in that scenario.

I did not retain exact execution times or the original query-plan output. The historical result therefore does not support a numerical latency improvement or a precise comparison of buffer usage.

At the product's actual notification volume, the two approaches produced no noticeable performance difference. The optimization was preventive.

### How to evaluate the query plan

To compare these strategies in another application, execute equivalent queries against the same dataset using:

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT ...
```

For the offset query, compare shallow and deep offsets. For the keyset query, use a cursor corresponding to the same position in the ordered result.

Inspect:

- The chosen scan type and index.
- Actual rows processed and returned.
- Rows removed by filters.
- Explicit sorting operations.
- Buffer reads and hits.
- Execution time across repeated runs.

The cursor query should not be described as constant-time pagination solely because it removes `OFFSET`. Poor index alignment or selective filters can still make finding the next matching page expensive.

These are recommended evaluation steps. They do not represent additional query-plan measurements retained from the LawFlow comparison.

## Stable cursor boundaries do not freeze a live inbox

A composite cursor provides a deterministic continuation boundary. It does not create a database snapshot that persists across HTTP requests.

If newer notifications arrive before the current cursor, they do not shift its position as they would shift a numerical offset.

However, other changes can affect the traversal:

| Change                                | Possible effect                              |
| ------------------------------------- | -------------------------------------------- |
| New notification above the cursor     | Appears after refreshing the first page      |
| New notification below the cursor     | May appear on a subsequent page              |
| Deletion                              | Changes the remaining results                |
| Notification marked as read or unread | Changes membership in the filtered history   |
| Modification of an ordering field     | Can move a record across the cursor boundary |

For this reason, a stable cursor works best with ordering fields that remain unchanged during normal use.

LawFlow refreshes the read history from the first page when it needs a fresh view and merges loaded notifications by ID.

The composite cursor solves the ordering and continuation problem for that interaction. It does not guarantee an unchanged enumeration of records in a live database.

## When to use cursor pagination instead of OFFSET

Keyset pagination is useful for feeds, notification histories, activity logs, and other interfaces that load records sequentially.

Offset pagination remains a reasonable option for small datasets or interfaces that need direct navigation to arbitrary page numbers.

For a keyset implementation, the important decisions are:

- Define a deterministic ordering with a unique tie-breaker.
- Include every ordering field in the cursor.
- Match the continuation predicate to the sort direction.
- Preserve authorization filters on every request.
- Use indexes that support the query's filters and ordering.
- Evaluate concurrent changes to the underlying records.

In LawFlow, a timestamp and UUID provided the continuation boundary, while requesting one extra row removed the need for an exact total count.

The comparison with approximately 50,000 notifications supported the decision to replace deep offsets before they became a user-facing performance problem.

The main benefit was a query model better suited to the way users traverse notification history.

I used another database-level approach to notification generation in [fixing Supabase upsert errors with PostgreSQL partial unique indexes](/posts/partial-index-supabase-upsert). That change addressed duplicate writes rather than pagination reads.

## References

- [PostgreSQL — LIMIT and OFFSET](https://www.postgresql.org/docs/current/queries-limit.html)
- [PostgreSQL — Row and Array Comparisons](https://www.postgresql.org/docs/current/functions-comparisons.html)
- [PostgreSQL — Multicolumn Indexes](https://www.postgresql.org/docs/current/indexes-multicolumn.html)
- [PostgreSQL — Indexes and ORDER BY](https://www.postgresql.org/docs/current/indexes-ordering.html)
- [PostgreSQL — Partial Indexes](https://www.postgresql.org/docs/current/indexes-partial.html)
- [PostgreSQL — Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html)
- [Supabase — JavaScript or filter](https://supabase.com/docs/reference/javascript/or)
