---
title: "Fixing Supabase Upsert Error 42P10 with PostgreSQL Partial Unique Indexes"
description: Why Supabase upsert fails with PostgreSQL partial unique indexes, how to resolve error 42P10, and when replacing a partial index is safe.
date: 2026-10-01
tags: PostgreSQL, Supabase, TypeScript, Concurrency, Performance
project: lawflow
---

A Supabase upsert can fail even when PostgreSQL has a unique index on every column specified in `onConflict`.

If the index is partial, matching its columns may not be enough. PostgreSQL also needs to infer an index whose predicate is compatible with the conflict target. The Supabase JavaScript upsert API accepts conflict columns but does not expose an index predicate.

I encountered this problem while optimizing notification generation in [LawFlow](/projects/lawflow), a multi-tenant CRM. Replacing individual inserts with a batched upsert exposed a redundant partial unique index.

The corrected implementation reduced approximately 30–60 individual insert statements to one batch statement and improved elapsed time by roughly 20–40% in an isolated test.

The important part was identifying why the existing index could not serve as the conflict target without weakening the database's uniqueness guarantee.

## Why Supabase upsert returns PostgreSQL error 42P10

PostgreSQL returns the following error when it cannot infer a suitable index for an explicit `ON CONFLICT` target:

```text
ERROR: there is no unique or exclusion constraint matching the ON CONFLICT specification

SQLSTATE: 42P10
```

Common causes include:

- The conflict columns have no corresponding unique index or constraint.
- The conflict target contains a different set of columns from the unique index.
- The matching index is partial, but the conflict target does not supply a compatible predicate.

The third case caused the LawFlow failure.

Opening the notification panel recalculated reminders from leads, proposals, and activities. These calculations could produce notifications that already existed.

Each notification had a deduplication key identifying its purpose. Uniqueness applied to the combination of workspace, recipient, and deduplication key.

The existing index had this shape:

```sql
CREATE UNIQUE INDEX idx_notifications_dedupe_per_user
ON notifications (workspace_id, user_id, dedupe_key)
WHERE dedupe_key IS NOT NULL;
```

The corresponding Supabase operation was:

```ts
const { error } = await db.from("notifications").upsert(payload, {
  onConflict: "workspace_id,user_id,dedupe_key",
  ignoreDuplicates: true,
});

if (error) throw new Error(error.message);
```

Although the columns matched, PostgreSQL could not infer the partial index from that conflict target.

## Reproduce the partial unique index problem in PostgreSQL

The following minimal SQL example illustrates the same index-inference problem without requiring the LawFlow schema or a Supabase client.

Create a temporary table with a partial unique index:

```sql
CREATE TEMP TABLE upsert_demo (
  workspace_id integer NOT NULL,
  user_id integer NOT NULL,
  dedupe_key text NOT NULL
);

CREATE UNIQUE INDEX upsert_demo_dedupe_idx
ON upsert_demo (workspace_id, user_id, dedupe_key)
WHERE dedupe_key IS NOT NULL;
```

Execute an insert with a column-only conflict target:

```sql
INSERT INTO upsert_demo
  (workspace_id, user_id, dedupe_key)
VALUES
  (1, 10, 'activity-reminder')
ON CONFLICT (workspace_id, user_id, dedupe_key)
DO NOTHING;
```

The expected result is error `42P10`. The supplied values satisfy the index predicate, but that does not make the predicate part of the conflict target.

In direct PostgreSQL, the statement can supply the missing predicate:

```sql
INSERT INTO upsert_demo
  (workspace_id, user_id, dedupe_key)
VALUES
  (1, 10, 'activity-reminder')
ON CONFLICT (workspace_id, user_id, dedupe_key)
WHERE dedupe_key IS NOT NULL
DO NOTHING;
```

PostgreSQL can now infer the partial unique index. Repeating the statement leaves the existing row unchanged.

The `WHERE` expression belongs to the conflict target. It helps PostgreSQL identify the index that governs the conflict; it does not act as a filter on the rows supplied to `INSERT`.

:::comparison{label="Conflict target" left-title="Column list only" left="ON CONFLICT (workspace_id, user_id, dedupe_key) fails with 42P10 against the partial index." right-title="Column list and predicate" right="ON CONFLICT (workspace_id, user_id, dedupe_key) WHERE dedupe_key IS NOT NULL infers the partial index and leaves the existing row unchanged."}
:::

PostgreSQL documents these rules in its [INSERT and ON CONFLICT reference](https://www.postgresql.org/docs/current/sql-insert.html#SQL-ON-CONFLICT).

The limitation in the Supabase integration was that its [JavaScript upsert API](https://supabase.com/docs/reference/javascript/upsert) exposed the conflict columns without an equivalent option for the index predicate.

## When replacing a partial unique index is safe

A partial unique index enforces uniqueness only among rows that satisfy its predicate.

Removing that predicate can change the database's business rules. In LawFlow, however, the predicate was redundant.

All three indexed columns were already defined as `NOT NULL`:

- `workspace_id`
- `user_id`
- `dedupe_key`

Every valid notification therefore satisfied `dedupe_key IS NOT NULL`. The partial index did not select a smaller subset of the table.

I replaced it with a non-partial unique index:

```sql
CREATE UNIQUE INDEX idx_notifications_dedupe_per_user
ON notifications (workspace_id, user_id, dedupe_key);
```

The replacement preserved the existing uniqueness rule and allowed PostgreSQL to infer the index from the column-only conflict target supplied by Supabase.

The two index definitions represent the schema before and after the migration. They are not commands to execute together against the application database.

The Supabase upsert did not require another change:

```ts
await db.from("notifications").upsert(payload, {
  onConflict: "workspace_id,user_id,dedupe_key",
  ignoreDuplicates: true,
});
```

The schema and API now agreed on the uniqueness rule.

### Check nullable columns before changing the index

By default, a PostgreSQL unique index treats null values as distinct. Multiple rows containing null in an indexed column can therefore coexist.

In LawFlow, the `NOT NULL` constraints excluded that possibility before either index was considered.

If the columns are nullable, removing a partial predicate requires a separate assessment of the intended null behavior. PostgreSQL also supports `NULLS NOT DISTINCT` in current versions, but that changes how uniqueness treats null values.

See the [PostgreSQL unique index documentation](https://www.postgresql.org/docs/current/indexes-unique.html) for these semantics.

## When you should keep the partial unique index

Not every partial index has a redundant predicate.

Consider a table that allows historical memberships but permits only one active membership for each workspace and user:

```sql
CREATE UNIQUE INDEX active_membership_idx
ON memberships (workspace_id, user_id)
WHERE revoked_at IS NULL;
```

The predicate is part of the business rule. Several historical memberships may exist, but only one can remain active.

Replacing this index with an unconditional unique index would prevent the historical records from coexisting.

:::decision{title="Keep the predicate when it defines the rule."}
A predicate that only restates `NOT NULL` columns can go. One that separates active rows from historical rows stays.
:::

In this case, preserve the predicate and use an operation that can express the required conflict target:

```sql
INSERT INTO memberships (workspace_id, user_id)
VALUES (1, 10)
ON CONFLICT (workspace_id, user_id)
WHERE revoked_at IS NULL
DO NOTHING;
```

For a Supabase application, one option is to encapsulate the statement in a PostgreSQL function and call it through RPC. The function must retain the appropriate execution permissions, Row-Level Security behavior, and tenant authorization checks.

Another option, when the intended action is to ignore any applicable uniqueness conflict, is a direct SQL statement using `ON CONFLICT DO NOTHING` without an explicit conflict target. This has broader semantics and may suppress conflicts unrelated to the intended deduplication rule.

These are alternative designs, not changes implemented in LawFlow.

| Situation                                                        | Appropriate approach                                         |
| ---------------------------------------------------------------- | ------------------------------------------------------------ |
| The index predicate is redundant because of existing constraints | Consider a non-partial unique index                          |
| The predicate defines a business rule                            | Preserve the partial index                                   |
| The API cannot express the required predicate                    | Use a suitable SQL function or another database access path  |
| Null values affect uniqueness                                    | Verify the intended null semantics before changing the index |

The correct solution depends on the uniqueness rule the database must enforce, rather than the error message alone.

## Inspect the existing indexes and constraints

Before changing an index to resolve error `42P10`, inspect its actual definition.

The following query lists indexes on the notification table:

```sql
SELECT indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename = 'notifications';
```

Check the nullability of the conflict columns separately:

```sql
SELECT column_name, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'notifications'
  AND column_name IN (
    'workspace_id',
    'user_id',
    'dedupe_key'
  );
```

These diagnostic queries help determine whether the conflict target matches an existing index and whether a partial predicate can be removed without changing the uniqueness rule.

For a production migration, also consider existing duplicate data, index creation costs, and concurrent writes.

## Why ignoreDuplicates matters for notification generation

Supabase's `ignoreDuplicates: true` selects conflict behavior equivalent to `DO NOTHING` for the intended upsert target.

That distinction matters for notifications.

The new payload contains `read: false` because a newly generated notification should start as unread. Updating an existing notification with that payload could make a previously read notification unread again.

The desired behavior was:

| Existing notification        | Result                                          |
| ---------------------------- | ----------------------------------------------- |
| No matching notification     | Insert a new unread notification                |
| Matching unread notification | Preserve the existing record                    |
| Matching read notification   | Preserve its read status and original timestamp |

The operation is an insert-if-absent rather than an update of existing notification content.

The database's unique index determines whether the notification already exists.

## Keep deduplication in the database

Before this change, five calculation functions generated notification candidates and wrote them individually. Expected duplicate inserts raised PostgreSQL error `23505`, which the repository caught.

This preserved uniqueness, but ordinary notification generation could produce dozens of expected database errors.

I changed the calculation functions into synchronous functions that return candidate rows. Database reads remained in the orchestration step. The service collects the candidates and sends them to one repository operation, which returns immediately for an empty batch.

The database handles duplicates through the unique index and conflict action.

Fetching existing keys before inserting was another possible approach. However, it would add reads and would not eliminate the race between concurrent requests:

```text
Request A: check key → not found
Request B: check key → not found
Request A: insert notification
Request B: insert notification
```

An in-memory set could remove duplicate candidates inside one request, but it would not coordinate requests from different processes or browser tabs.

The unique index remains the final authority on uniqueness. The conflict action handles expected collisions without requiring the application to catch a separate exception for each duplicate candidate.

Unrelated database errors still propagate.

## Measure statement count separately from latency

I measured the change in June 2026, using an isolated workspace seeded with leads, proposals, and activities.

The comparison counted notification-generation write statements when opening the notification panel with unread notifications.

:::benchmark{label="Benchmark / LawFlow" before="~30–60" after="1" before-label="Individual inserts" after-label="One batch" note="Write statements when opening the notification panel · June 2026 · duplicate-key errors (23505) ~30–60 → 0 · statement reduction ~97–98% · elapsed time ~20–40% lower"}
:::

The old inserts already ran concurrently through `Promise.all`. Replacing them with one batch therefore did not eliminate 30–60 sequential network round trips.

PostgreSQL still checks each proposed row against the unique index. Candidate reads and the final inbox query also remain.

The statement-count reduction is larger than the measured latency improvement because those metrics describe different parts of the operation.

A smaller workspace would produce fewer candidates and could show a smaller absolute improvement. The isolated comparison does not establish equivalent production latency or database resource savings.

## Test the conflict behavior at the database boundary

The repository tests checked batch payloads, conflict options, timestamp mapping, and empty-input behavior. Service tests checked which notification candidates the calculation rules generated.

Those tests helped preserve the existing notification behavior during the refactor.

However, a mocked repository test cannot establish whether PostgreSQL can infer an index from the generated conflict target. That requires executing the statement against a database with the actual schema.

Useful additional integration checks include:

- Inserting a new notification.
- Repeating the operation with the same deduplication key.
- Preserving the read status of an existing notification.
- Submitting overlapping batches concurrently.
- Using the same deduplication key for different recipients or workspaces.
- Propagating database errors unrelated to duplicate notifications.

These are recommended regression scenarios, rather than additional tests reported as part of the original measurement.

## Match the conflict target to the uniqueness rule

The Supabase upsert failure exposed a mismatch between the database index and the conflict target available through the application API.

Because the partial predicate was redundant, replacing the index preserved the existing uniqueness guarantee and enabled batched notification writes.

The refactor reduced approximately 30–60 individual inserts to one batch operation. Notification generation itself remains on the request path; the change does not introduce background processing.

When diagnosing PostgreSQL error `42P10`, inspect both the indexed columns and any index predicate. If the predicate defines a business rule, preserve it and adapt the database operation. If existing constraints make the predicate redundant, a non-partial unique index may be the simpler solution.

## References

- [PostgreSQL — INSERT and ON CONFLICT](https://www.postgresql.org/docs/current/sql-insert.html)
- [PostgreSQL — Partial Indexes](https://www.postgresql.org/docs/current/indexes-partial.html)
- [PostgreSQL — Unique Indexes](https://www.postgresql.org/docs/current/indexes-unique.html)
- [Supabase — JavaScript Upsert](https://supabase.com/docs/reference/javascript/upsert)
- [Supabase Discussion #12565 — Upserts with partial indexes](https://github.com/orgs/supabase/discussions/12565)
