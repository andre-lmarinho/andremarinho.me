---
title: "Event Sourcing Snapshot Consistency: When Versions and State Disagree"
description: How a PostgreSQL event append advanced snapshot versions without updating their state, and how server-side event replay addressed the inconsistency in Turistar.
date: 2026-07-28
tags: PostgreSQL, Event Sourcing, Supabase, Data Integrity, Concurrency
project: turistar
---

In an event-sourced application, a snapshot can have the correct version number and still contain incorrect state.

I encountered this problem while investigating stored itinerary data in [Turistar](/projects/turistar), a collaborative travel planner.

The database successfully appended events and advanced the snapshot version. However, the snapshot's itinerary remained old or empty because the application omitted an optional argument containing the updated state.

The event append and snapshot update were part of the same database transaction. The problem was not a partial transaction failure. It was a persistence contract that allowed the version and its corresponding state to disagree.

The investigation led to a server-side snapshot builder, introduced in [January 2026](https://github.com/andre-lmarinho/turistar/commit/7ef57059a9e79eaa7928b2e904016bdedb224ecf). The builder applies incoming events before persistence and supplies the resulting state alongside the event batch.

## What an event sourcing snapshot must represent

Turistar represents itinerary changes through events such as `activity.created`, `activity.moved`, and `day.reordered`.

Each accepted event receives a monotonically increasing version within its plan. Clients interpret these events through a shared reducer.

Replaying the complete event history every time a user opens an itinerary would require processing an increasing number of historical changes.

A snapshot provides a materialized starting point. It allows the reader to load existing state and apply only the events that follow its version.

The relationship can be expressed as:

```text
snapshot at version v
  + events v+1 through n
  = itinerary at version n
```

The snapshot version is a statement about which events its content already reflects.

Consider an illustrative event history:

| Version | Event             | Resulting state |
| ------- | ----------------- | --------------- |
| 1       | Create day        | Empty day       |
| 2       | Create activity A | A               |
| 3       | Create activity B | A, B            |
| 4       | Delete activity A | B               |

A snapshot at version 4 should contain activity B.

If its version is 4 but its content still contains only activity A, a client requesting events after version 4 receives none of the changes required to repair that state.

The event history and snapshot version can agree numerically while their contents disagree.

:::figure{label="FIG. 01" meta="TURISTAR / SNAPSHOT" caption="The snapshot reports version 4, but its state still reflects only activity A. A client asking for events after version 4 receives nothing that repairs it."}
<svg viewBox="0 0 360 292" role="img" aria-labelledby="fig-snapshot-version">
  <title id="fig-snapshot-version">Events create a day, add activity A, add activity B, then delete activity A. The stored snapshot says version 4 but still contains A. The expected state at version 4 is B, and no later events are available to correct it.</title>
  <defs>
    <marker id="fig-snapshot-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0 L8 4 L0 8" fill="none" stroke-width="1.5" class="stroke-faint"/>
    </marker>
  </defs>
  <g class="font-body" text-anchor="middle">
    <text x="16" y="20" font-size="9.5" text-anchor="start" class="fill-muted">Event stream</text>
    <g class="fill-surface-2 stroke-border">
      <rect x="16" y="30" width="72" height="28" rx="4"/>
      <rect x="96" y="30" width="72" height="28" rx="4"/>
      <rect x="176" y="30" width="72" height="28" rx="4"/>
      <rect x="256" y="30" width="72" height="28" rx="4"/>
    </g>
    <g font-size="9.5" class="font-mono fill-foreground">
      <text x="52" y="49">v1 day</text>
      <text x="132" y="49">v2 +A</text>
      <text x="212" y="49">v3 +B</text>
      <text x="292" y="49">v4 −A</text>
    </g>
    <path d="M88 44 H96 M168 44 H176 M248 44 H256" fill="none" marker-end="url(#fig-snapshot-arrow)" class="stroke-faint"/>
    <rect x="16" y="88" width="150" height="76" rx="5" class="fill-surface-2 stroke-border"/>
    <text x="28" y="106" font-size="9" text-anchor="start" class="fill-muted">stored snapshot</text>
    <text x="28" y="128" font-size="11" text-anchor="start" class="font-mono fill-accent">version 4</text>
    <text x="28" y="150" font-size="11" text-anchor="start" class="font-mono fill-warning">state: A</text>
    <text x="180" y="132" font-size="14" class="fill-warning">≠</text>
    <rect x="194" y="88" width="150" height="76" rx="5" class="fill-surface-2 stroke-border"/>
    <text x="206" y="106" font-size="9" text-anchor="start" class="fill-muted">expected state</text>
    <text x="206" y="128" font-size="11" text-anchor="start" class="font-mono fill-accent">version 4</text>
    <text x="206" y="150" font-size="11" text-anchor="start" class="font-mono fill-foreground">state: B</text>
    <text x="16" y="190" font-size="9.5" text-anchor="start" class="fill-muted">Client requests events after version 4</text>
    <path d="M180 196 V212" fill="none" marker-end="url(#fig-snapshot-arrow)" class="stroke-faint"/>
    <rect x="100" y="214" width="160" height="26" rx="4" class="fill-surface-2 stroke-border"/>
    <text x="180" y="231" font-size="9.5" class="fill-foreground">No events returned</text>
    <text x="180" y="272" font-size="9" class="fill-muted">Nothing repairs the stale state.</text>
  </g>
</svg>
:::

A correct version number is not evidence that the corresponding events were applied.

## How an optional RPC argument created inconsistent snapshots

The [repository before the fix](https://github.com/andre-lmarinho/turistar/blob/d4a77936cf63cca562ef53c1761f47402a8c59fc/src/features/app/planner/server/repositories/PlanEventsRepository.ts) called the PostgreSQL function through Supabase:

```ts
await supabase.rpc("append_plan_events", {
  plan_id: planId,
  base_version: baseVersion,
  events,
});
```

The caller supplied the plan identifier, expected base version, and incoming events.

It did not supply the resulting snapshot state.

The [historical SQL function](https://github.com/andre-lmarinho/turistar/blob/0cb77827fe3979d0dcd7adc7dd928b5e4ad1e2d8/supabase/migrations/20250212134000_append_plan_events.sql) accepted that omission because its fourth argument defaulted to `NULL`:

```sql
CREATE OR REPLACE FUNCTION append_plan_events(
  plan_id UUID,
  base_version BIGINT,
  events JSONB,
  snapshot_state JSONB DEFAULT NULL
)
```

After validating the base version and inserting the events, the function updated the snapshot:

```sql
UPDATE plan_snapshots
SET version = new_version,
    state = COALESCE(snapshot_state, plan_snapshots.state),
    updated_at = NOW()
WHERE plan_snapshots.plan_id = append_plan_events.plan_id;
```

When `snapshot_state` was absent, `COALESCE` retained the existing state.

The version still advanced.

If the snapshot did not yet exist, the insertion path used an empty itinerary as its fallback:

```sql
COALESCE(snapshot_state, '{"days":[]}'::JSONB)
```

The resulting behavior allowed a snapshot to describe more events than its content actually reflected.

## Atomicity is not enough to guarantee snapshot consistency

The event append and snapshot update were executed inside the same PostgreSQL transaction.

That prevented a particular class of partial failures: an event insertion succeeding independently of a failed snapshot write.

However, both operations could succeed while persisting an invalid combination of values.

The distinction is important:

| Guarantee             | Responsibility                                                 |
| --------------------- | -------------------------------------------------------------- |
| Transaction atomicity | Commit the database operations together or roll them back      |
| Version consistency   | Associate the snapshot with the expected event-stream position |
| State consistency     | Ensure the snapshot reflects the events through that position  |

A transaction can enforce the first guarantee without establishing the third.

The historical function accepted a state that was absent and advanced its version anyway. PostgreSQL executed the supplied instructions correctly.

The missing guarantee belonged to the application's persistence contract.

This is also why a successful append response is insufficient evidence that a materialized snapshot contains the expected state.

## Build the next snapshot on the server

The January correction introduced a server-side snapshot builder.

The [server append flow](https://github.com/andre-lmarinho/turistar/blob/7ef57059a9e79eaa7928b2e904016bdedb224ecf/src/features/events/services/eventsQueries.ts) fetches the current snapshot, prepares the resulting state, and passes it to the repository with the incoming events.

The revised flow is:

```text
Fetch current snapshot
  → Check expected base version
  → Apply incoming events with the shared reducer
  → Serialize the resulting state
  → Send events and snapshot state to PostgreSQL
  → Validate the base version under the database lock
  → Persist events and snapshot together
```

The server uses the same event reducer that interprets the itinerary's event history.

This avoids introducing a separate implementation of the itinerary's state transitions inside PostgreSQL.

The central part of the [snapshot builder](https://github.com/andre-lmarinho/turistar/blob/7ef57059a9e79eaa7928b2e904016bdedb224ecf/src/features/snapshots/services/snapshotStateBuilder.ts) assigns consecutive versions to the incoming events and applies them to the selected base snapshot:

```ts
const createdAt = new Date().toISOString();

const eventRecords = events.map((event, index) =>
  toEventRecord(event, baseVersion + index + 1, createdAt)
);

const next = reduceEvents(baseSnapshot, eventRecords);

return toSnapshotState(next.days);
```

The state conversion removes undefined fields through JSON serialization before the result is sent as JSONB.

The [updated repository](https://github.com/andre-lmarinho/turistar/blob/7ef57059a9e79eaa7928b2e904016bdedb224ecf/src/features/events/repositories/EventsRepository.ts) adds the calculated state to the RPC arguments when it is available:

```ts
const args: AppendPlanEventsArgs = {
  plan_id: planId,
  base_version: baseVersion,
  events,
  ...(snapshotState ? { snapshot_state: snapshotState } : {}),
};
```

The database still assigns the authoritative event versions.

The server calculates the expected next state using the same base version that the database must validate before accepting the append.

This removes the need for a separate snapshot update after a successful event append in the normal state-building path.

## Protect against concurrent event appends

Calculating the snapshot on the server introduces a read-before-write interval.

Another client can append events after the server reads the current snapshot but before its calculated state reaches PostgreSQL.

The historical SQL function handles conflicts on an existing snapshot through a row lock:

```sql
SELECT version INTO current_version
FROM plan_snapshots
WHERE plan_snapshots.plan_id = append_plan_events.plan_id
FOR UPDATE;
```

It then compares the supplied base version with the current version:

```sql
IF base_version <> current_version THEN
  RETURN json_build_object(
    'version', current_version,
    'inserted_events', '[]'::JSON
  );
END IF;
```

Consider two append requests based on version 10:

| Step                      | Request A           | Request B           |
| ------------------------- | ------------------- | ------------------- |
| Read snapshot             | Version 10          | Version 10          |
| Build next state          | Based on version 10 | Based on version 10 |
| Acquire snapshot row lock | First               | Waits               |
| Validate base version     | Matches             | No longer matches   |
| Result                    | Append accepted     | No events inserted  |

Once request A advances the snapshot version, request B cannot append its batch using the outdated base version.

This combines a pessimistic row lock with an optimistic version check.

The server-side snapshot calculation does not replace the database's concurrency control. Both are necessary for this persistence flow.

There is an important limitation in the historical SQL function: the row lock applies to an existing snapshot. A query that finds no snapshot row cannot lock that missing row.

Concurrent initialization therefore requires separate consideration. The existing-row conflict behavior should not be interpreted as proof that every first-append race is handled.

PostgreSQL documents these locking semantics in its [explicit locking reference](https://www.postgresql.org/docs/current/explicit-locking.html).

## Rebuild an empty snapshot from the event history

The original defect also left some snapshots with a nonzero version and an empty itinerary.

A later append cannot safely use that empty materialization as its starting point if it does not represent the existing event history.

The server detects this condition and requests the plan's events from version zero:

```ts
const history =
  snapshot.version > 0 && snapshot.days.length === 0
    ? await fetchEvents(planId, 0, client)
    : undefined;
```

The builder checks that history is available and that its highest event version matches the requested base version:

```ts
const latestVersion = history.reduce(
  (max, event) => Math.max(max, event.version),
  0
);

if (latestVersion !== baseVersion) return null;
```

It then replays the historical events from an empty starting state:

```ts
const rebuilt = reduceEvents({ ...snapshot, version: 0, days: [] }, history);
```

The incoming batch is applied to the reconstructed state.

This recovery path allows a later append to rebuild an empty materialization from the retained event log rather than preserving its incorrect content.

### Recovery does not establish complete event history integrity

An empty itinerary with a nonzero version is not necessarily incorrect. The event history may legitimately describe a plan from which all days were removed.

Replaying the history allows the application to reconstruct the expected state for that condition.

However, the historical builder does not validate every nonempty snapshot against its event history.

Checking the highest event version also does not establish that every preceding event exists.

For example, a history containing versions 1, 2, and 4 still has a highest version of 4, despite the missing version 3.

A complete recovery mechanism would need to consider event continuity, ordering, and the expected relationship between the retained history and the materialized state.

Those stronger checks were not part of the January correction.

## The remaining weakness in the persistence contract

The snapshot builder returns `null` in several situations:

- The incoming event array is empty.
- The snapshot version does not match the requested base version.
- Recovery requires historical events that are unavailable.
- The highest historical version does not match the base version.

Returning `null` does not itself reject the append.

The historical server flow still calls the repository:

```ts
const data = await appendEventsRepository(planId, baseVersion, events, {
  client,
  snapshotState: snapshotState ?? undefined,
});
```

If the builder cannot produce state, the RPC argument can still be omitted.

A base-version conflict is checked again in PostgreSQL. However, an unsuccessful snapshot reconstruction with a matching base version can still reach the original SQL fallback.

The correction therefore improves the normal append path and addresses a specific recovery condition. It does not establish an unconditional database guarantee that every accepted append contains a corresponding snapshot.

For a stronger persistence contract, I would consider rejecting nonempty event batches when the required snapshot state cannot be produced, and making that requirement explicit at the database boundary.

That would prevent an omitted state from silently advancing the snapshot version. Establishing that a supplied state is semantically correct would still require separate validation.

These are possible improvements, not behavior introduced by the historical correction.

## Test snapshot content, not only its version

The [snapshot builder tests](https://github.com/andre-lmarinho/turistar/blob/7ef57059a9e79eaa7928b2e904016bdedb224ecf/src/features/snapshots/services/snapshotStateBuilder.test.ts) cover empty event batches, mismatched base versions, missing recovery history, and successful state construction.

The successful append test checks the actual itinerary content:

```ts
expect(state.days).toHaveLength(1);
expect(state.days[0].activities).toHaveLength(1);
expect(state.days[0].activities[0].id).toBe("a1");
```

An assertion that the version increased would not have detected the original defect.

The test instead verifies that applying an event produces the expected activity in the materialized state.

For additional database-level regression coverage, I would evaluate the following scenarios:

| Scenario                                      | Expected behavior                                    |
| --------------------------------------------- | ---------------------------------------------------- |
| Valid append                                  | Persist events and their resulting snapshot together |
| Concurrent append against an outdated version | Reject the outdated batch                            |
| Snapshot construction failure                 | Do not silently advance a materialized checkpoint    |
| Empty snapshot with complete history          | Reconstruct the expected itinerary                   |
| Missing historical event                      | Detect incomplete history before recovery            |
| Concurrent first append                       | Preserve stream and snapshot consistency             |

These are recommended validation scenarios rather than tests reported as completed in the January change.

The builder tests establish behavior at the state-calculation boundary. They do not independently establish the transaction and concurrency behavior of the PostgreSQL function.

## Treat the snapshot version as a consistency invariant

The original Turistar defect was not caused by a failed database transaction or by event versioning itself.

It came from advancing a materialized checkpoint without requiring the state associated with that checkpoint.

The server-side builder addressed the normal append path by deriving the new snapshot from the existing state and incoming events. PostgreSQL retained responsibility for accepting the event batch against the expected version.

The historical recovery path also allowed a later append to reconstruct an empty snapshot from the retained event history.

I did not retain the exact SQL queries used during the investigation or a count of affected users. The linked repository history preserves the missing argument, SQL fallback, state-building change, and associated tests.

A related consistency problem appeared later in Turistar's collaborative interface, where [committing a stale drag-and-drop draft could overwrite remote changes](/posts/drag-and-drop-with-realtime).

Both cases illustrate the importance of the contract between application state and persistence.

An event log records accepted changes. A snapshot represents those changes through a particular version. The consistency of an event-sourced application depends on preserving the relationship between them, not simply on advancing their version numbers.

## References

- [PostgreSQL — Transactions](https://www.postgresql.org/docs/current/tutorial-transactions.html)
- [PostgreSQL — Explicit Locking](https://www.postgresql.org/docs/current/explicit-locking.html)
- [Supabase — Database Functions](https://supabase.com/docs/guides/database/functions)
