---
title: "Handling Realtime Updates During Drag and Drop in React"
description: How Turistar separates drag previews from persisted state, prevents stale drafts from overwriting remote changes, and uses ID-based move operations in a collaborative React application.
date: 2026-10-04
tags: React, Realtime, Event Sourcing, Drag and Drop, State Management
project: turistar
---

Drag-and-drop interactions become more complex when other users can modify the same data during an active gesture.

A local drag preview can make the interface responsive and avoid unnecessary network requests. However, committing that preview as the complete next application state can overwrite changes made by another client.

I encountered this problem in [Turistar](/projects/turistar), a collaborative travel planner built with React and dnd-kit.

The January 2026 implementation separated drag previews from persistence. In a later simulation using that revision, seven effective reorder steps required only one final commit instead of seven hypothetical persistence calls.

That design introduced another problem: the local draft could become stale while remote changes continued to arrive.

In September, I replaced whole-draft commits with ID-based move operations. The drag preview became a projection over the latest shared state, and dropping an activity communicated the intended move rather than submitting a replacement itinerary.

## Separate drag previews from persisted state

A single drag gesture can produce many intermediate positions before the user releases a card.

Those positions are useful for visual feedback, but most do not represent changes the user intends to persist.

The original Turistar board maintained two representations:

| State            | Responsibility                                     |
| ---------------- | -------------------------------------------------- |
| Shared itinerary | Represents the application's collaborative state   |
| Local drag draft | Displays intermediate positions during the gesture |

The [January board component](https://github.com/andre-lmarinho/turistar/blob/acec418455c17b70977bbc64a58e165ab703964f/src/features/activityBoard/components/ActivityBoard.tsx) initialized a local draft and supplied separate callbacks for preview updates and final commits.

The relevant code had this structure:

```tsx
const [draftDays, setDraftDays] = useState(days);

const {
  activeId,
  handleDragStart,
  handleDragOver,
  handleDragEnd,
  handleDragCancel,
} = useDragHandlers(draftDays, {
  onDaysChange: setDraftDays,
  onDaysCommit: handleDaysCommit,
});
```

The drag handler updates `draftDays` while the user moves an activity. The shared application state is updated only when the gesture produces a final change.

The [original drag hook](https://github.com/andre-lmarinho/turistar/blob/acec418455c17b70977bbc64a58e165ab703964f/src/features/activityBoard/hooks/useDragHandlers.ts) also uses `requestAnimationFrame` to schedule preview updates. It retains the latest hovered target and allows at most one pending frame callback.

That scheduling reduces redundant local work. The separation between preview and commit prevents intermediate positions from becoming persisted changes.

These mechanisms address different concerns:

- Frame scheduling controls how frequently the local preview updates.
- The commit boundary controls when the application publishes a change.

Canceling the gesture clears the drag state without publishing the draft.

## How separating previews reduced persistence calls

In August 2026, I simulated a drag using the historical [applyDragMove implementation](https://github.com/andre-lmarinho/turistar/blob/acec418455c17b70977bbc64a58e165ab703964f/src/features/activityBoard/lib/dragUtils.ts).

The scenario contained four days with four activities per day. The drag moved an activity across a full column and into the next.

The simulation counted seven effective reorder steps.

| Persistence strategy            | Calls for the modeled gesture |
| ------------------------------- | ----------------------------: |
| Publish every effective reorder |                             7 |
| Commit the final changed order  |                             1 |

That represents approximately 86% fewer persistence calls for this particular modeled interaction.

:::benchmark{label="Simulation / Turistar" before="7" after="1" before-label="Publish every reorder" after-label="Final commit" note="Persistence calls for the modeled gesture · 4 days × 4 activities · ~86% fewer calls · code-level simulation, not a browser benchmark"}
:::

The comparison does not count every pointer event. It counts intermediate steps that actually changed the order.

It also does not establish a reduction of seven database statements to one. A persistence call can produce several events or database operations.

This was a code-level simulation, not a browser performance benchmark or a measurement of production network traffic.

Shorter gestures may produce fewer intermediate changes. An unchanged or canceled gesture may produce no persisted mutation.

The principle is to keep temporary interaction state local and publish only meaningful changes.

## Why freezing state during a drag creates a stale-draft problem

Realtime collaboration introduces another source of changes: remote events.

The original board synchronized its local draft with incoming shared state only when no activity was being dragged.

```tsx
useEffect(() => {
  if (!activeId) {
    setDraftDays(days);
  }
}, [activeId, days]);
```

This prevented an incoming remote update from replacing the entire array rendered by an active gesture.

For example, a remote reorder could update the shared itinerary without immediately moving the activity underneath the local user's pointer.

A debounce on persistence would not provide this behavior. It could delay network requests while still allowing incoming state to replace the active drag preview.

The frozen draft solved a visual stability problem, but it created two versions of the itinerary:

```text
Shared state
  → Continues receiving remote events

Local drag draft
  → Retains the state captured before those events
  → Applies temporary drag positions
```

That difference becomes important when the user drops the card.

## How a stale drag preview can delete another user's data

The January implementation committed the complete final `DayPlan[]`.

The [collaboration hook](https://github.com/andre-lmarinho/turistar/blob/acec418455c17b70977bbc64a58e165ab703964f/src/features/events/hooks/usePlanCollaboration.ts) compared that array with its latest shared state:

```ts
const events = diffEvents(planId, snapshotRef.current, nextDays, actorId);
```

The comparison assumes that differences between the two arrays represent intentional changes.

That assumption becomes unsafe when the supplied array is a stale drag draft.

Consider two clients editing the same itinerary:

| Step                     | Client A's drag draft | Current shared state |
| ------------------------ | --------------------- | -------------------- |
| Initial state            | A, B, C               | A, B, C              |
| Client A starts moving A | B, A, C               | A, B, C              |
| Client B adds D          | B, A, C               | A, B, C, D           |
| Client A drops A         | B, A, C               | A, B, C, D           |

Client A intends to move activity A.

However, its submitted draft also omits activity D.

The historical [diffEvents implementation](https://github.com/andre-lmarinho/turistar/blob/acec418455c17b70977bbc64a58e165ab703964f/src/features/events/lib/diffEvents.ts) generates an `activity.deleted` event when an activity present in the previous state is absent from the next state.

The stale draft can therefore produce two kinds of changes:

:::figure{label="FIG. 01" meta="TURISTAR / STALE DRAFT" caption="A whole-draft commit can describe an unrelated remote addition as a deletion. An ID-based move applies the user's intent to the latest itinerary." width="full"}
<svg viewBox="0 0 660 332" role="img" aria-labelledby="fig-stale-draft">
  <title id="fig-stale-draft">A frozen draft omits activity D, which a remote client added, so diffing the draft against shared state produces a move and an unintended deletion. An ID-based move names activity A, its destination and anchor, and preserves D when applied to the latest state.</title>
  <defs>
    <marker id="fig-stale-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0 L8 4 L0 8" fill="none" stroke-width="1.5" class="stroke-faint"/>
    </marker>
    <marker id="fig-stale-arrow-accent" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0 L8 4 L0 8" fill="none" stroke-width="1.5" class="stroke-accent"/>
    </marker>
  </defs>
  <g class="font-body">
    <rect x="4" y="4" width="652" height="160" rx="6" fill="none" stroke-dasharray="4 4" class="stroke-warning"/>
    <text x="16" y="26" font-size="10.5" class="fill-warning">January: commit the frozen draft</text>
    <g font-size="9.5">
      <text x="16" y="56" class="fill-muted">Shared</text>
      <text x="120" y="56" class="fill-foreground">A · B · C · D</text>
      <text x="16" y="84" class="fill-muted">Draft</text>
      <text x="120" y="84" class="fill-foreground">B · A · C</text>
    </g>
    <path d="M300 70 H340" fill="none" marker-end="url(#fig-stale-arrow)" class="stroke-faint"/>
    <rect x="344" y="52" width="120" height="36" rx="4" class="fill-surface-2 stroke-border"/>
    <text x="404" y="74" font-size="9.5" text-anchor="middle" class="fill-foreground">diff</text>
    <path d="M464 70 H484" fill="none" marker-end="url(#fig-stale-arrow)" class="stroke-faint"/>
    <rect x="488" y="52" width="156" height="36" rx="4" class="fill-surface-2 stroke-border"/>
    <text x="566" y="74" font-size="9.5" text-anchor="middle" class="fill-foreground">move A <tspan class="fill-warning">+ delete D</tspan></text>
    <text x="16" y="136" font-size="9" class="fill-muted">D was added remotely. The draft never saw it.</text>

    <rect x="4" y="180" width="652" height="146" rx="6" fill="none" stroke-dasharray="4 4" class="stroke-accent"/>
    <text x="16" y="202" font-size="10.5" class="fill-accent">September: publish the move</text>
    <g font-size="9.5">
      <text x="16" y="232" class="fill-muted">Shared</text>
      <text x="120" y="232" class="fill-foreground">A · B · C · D</text>
      <text x="16" y="260" class="fill-muted">Intent</text>
      <text x="120" y="260" class="fill-foreground">move A before C</text>
    </g>
    <path d="M300 246 H340" fill="none" marker-end="url(#fig-stale-arrow-accent)" class="stroke-accent"/>
    <rect x="344" y="228" width="120" height="36" rx="4" class="fill-accent/7 stroke-accent"/>
    <text x="404" y="250" font-size="9.5" text-anchor="middle" class="fill-accent">apply to latest</text>
    <path d="M464 246 H484" fill="none" marker-end="url(#fig-stale-arrow-accent)" class="stroke-accent"/>
    <rect x="488" y="228" width="156" height="36" rx="4" class="fill-surface-2 stroke-border"/>
    <text x="566" y="250" font-size="9.5" text-anchor="middle" class="fill-foreground">B · A · C · D</text>
    <text x="16" y="302" font-size="9" class="fill-muted">Unrelated remote changes survive.</text>
  </g>
</svg>
:::

The same problem applies to concurrent edits. If another client changes an activity's title, the frozen draft may still contain the old title. The historical diff can interpret that difference as an intentional update.

Event versioning alone cannot recover the user's intent once the application has translated a stale draft into incorrect domain events.

The defect belongs to the historical whole-draft commit design. I did not measure its occurrence frequency or the duration of the race window.

## Represent the user's move instead of replacing the list

The [September implementation](https://github.com/andre-lmarinho/turistar/commit/151498387e729ca5759137a7de6a37686452a817) removed the whole-draft commit boundary.

Instead of retaining a complete replacement itinerary, the drag hook retains:

- The ID of the active activity.
- The intended destination day.
- The ID of the activity that should follow the moved activity, when applicable.

The destination contract is:

```ts
interface ActivityDestination {
  toDayId: string;
  beforeActivityId?: string;
}
```

Dropping an activity invokes the move callback:

```ts
onActivityMove(activityId, {
  toDayId,
  beforeActivityId,
});
```

This describes a domain operation rather than a replacement document.

For example:

```text
Move activity A
  → To day 2
  → Before activity C
```

The operation does not include unrelated activities, their titles, descriptions, or other fields.

As a result, the drag cannot describe an unrelated remote addition as a deletion merely because that addition was absent from a local preview.

:::decision{title="Publish the move, not the document."}
A whole-draft commit can describe changes the user never made. Naming the activity, destination and anchor lets the operation apply to the latest itinerary.
:::

### Why use IDs instead of array indexes?

An array index describes a position in a particular version of a list.

If another client inserts or removes an item before that position, the same index can refer to a different destination.

An ID-based destination describes a relationship between entities:

| Destination representation | Meaning                                           |
| -------------------------- | ------------------------------------------------- |
| `index: 3`                 | Move to the fourth position in a particular array |
| `beforeActivityId: "c"`    | Move before activity C                            |
| No `beforeActivityId`      | Move to the end of the destination day            |

The second representation can remain meaningful after unrelated list changes.

It still requires a policy for cases where the reference activity no longer exists. The ID identifies the intended anchor; it does not guarantee that the anchor remains available.

## Project the drag preview over the latest shared state

The September implementation also changes how the board derives its visible state.

Instead of freezing the complete itinerary, the [drag hook](https://github.com/andre-lmarinho/turistar/blob/151498387e729ca5759137a7de6a37686452a817/src/modules/planner/hooks/useDragHandlers.ts) projects the active move over the latest `days`.

The central expression is:

```tsx
const previewDays =
  activeId && destination
    ? moveActivityOperation(days, String(activeId), destination).reduce(
        applyEvent,
        days,
      )
    : days;
```

The preview is derived from two inputs:

```text
Latest shared itinerary
          +
Current drag intention
          ↓
   Rendered preview
```

If a remote update changes an unrelated activity's title, the shared itinerary receives that change. The next preview applies the local move to the updated itinerary instead of restoring the old title from a frozen draft.

The preview does not itself publish the operation. It calculates the state the user should see during the gesture.

Dropping publishes the move intention. Canceling removes that intention and returns the preview to the shared state.

Unlike the earlier frozen draft, the new projection allows remote changes to remain visible during the gesture.

That does not guarantee that every remote structural change will be visually seamless. It addresses the stale-document problem by avoiding a separate, complete replacement state.

## Translate the move intention into a domain event

The [moveActivityOperation helper](https://github.com/andre-lmarinho/turistar/blob/151498387e729ca5759137a7de6a37686452a817/src/features/events/lib/planOperations.ts) resolves the move against the itinerary supplied to it.

It finds the activity's current source day and the requested destination day, removes the active activity from the destination's candidate ordering, and resolves the position relative to the requested anchor.

The resulting operation has this structure:

```ts
{
  type: "activity.moved",
  payload: {
    activityId,
    fromDayId: source.id,
    toDayId,
    position: midpoint(
      remaining[index - 1]?.position,
      remaining[index]?.position,
    ),
  },
}
```

This excerpt shows the operation returned by the helper. Event persistence and version management remain separate concerns.

The position is calculated from neighboring activities rather than supplied as a fixed array index captured at the start of the drag.

The helper also defines behavior when the shared state changes:

| Condition                                         | Operation behavior                    |
| ------------------------------------------------- | ------------------------------------- |
| Activity no longer exists                         | Return no move                        |
| Destination day no longer exists                  | Return no move                        |
| Destination anchor no longer exists               | Resolve to the end of the day         |
| Move leaves the activity in its existing position | Return no move                        |
| Valid changed destination                         | Produce an `activity.moved` operation |

The missing-anchor fallback is part of this implementation's conflict behavior. Another application might instead reject the move or ask the user to select a new destination.

These decisions belong to the domain operation, not exclusively to the drag-and-drop component.

## Test realtime changes during an active drag

The September revision includes a [regression test](https://github.com/andre-lmarinho/turistar/blob/151498387e729ca5759137a7de6a37686452a817/src/modules/planner/hooks/useDragHandlers.test.ts) that exercises a remote update while a drag is active.

The test uses Vitest and React Testing Library's `renderHook`.

It starts dragging activity `a1`, moves the preview into another day, and then rerenders the hook with updated remote data. The remote data changes the title of activity `a2`.

The following excerpts preserve the relevant assertions from that test:

```ts
rerender({ days: remoteDays });

expect(result.current.previewDays[0].activities[0].title).toBe("Remote title");
```

The updated preview retains the remote title while the local drag remains active.

The test then completes the gesture and checks the published move contract:

```ts
expect(onActivityMove).toHaveBeenCalledWith("a1", {
  toDayId: "2",
  beforeActivityId: undefined,
});
```

The callback receives the activity ID and destination rather than the complete itinerary.

The same test checks that the preview returns to the supplied shared state after the gesture ends.

Other tests in the historical revision cover cancellation, invalid drop targets without a preceding valid destination, and dropping before another activity.

The [operation tests](https://github.com/andre-lmarinho/turistar/blob/151498387e729ca5759137a7de6a37686452a817/src/features/events/lib/planOperations.test.ts) also check moves within and across days, missing activities or destination days, and operations that leave the activity in its existing position.

These tests protect the local projection and move-operation contract. They do not simulate two complete browser sessions delivering concurrent events over a real network.

Additional integration scenarios worth evaluating include:

- A remote addition to the destination day during a drag.
- A remote deletion of the dragged activity.
- Removal of the destination anchor.
- Concurrent moves of the same activity.
- Rejected persistence after the local move preview.

## Optimistic previews do not provide complete conflict resolution

The new contract prevents a particular class of stale-state errors: replacing unrelated shared data with values from a local interaction draft.

It does not resolve every possible concurrent modification.

Two users can still move the same activity to different destinations. One user can remove a destination while another is preparing a move. An ordering reference can disappear before an operation is processed.

Those cases require explicit policies for accepting, rejecting, ordering, or recalculating operations.

Turistar uses an event-sourced collaboration model. It does not claim Conflict-free Replicated Data Type (CRDT) semantics or automatic conflict-free merging of arbitrary concurrent changes.

There is also a distinction between an interaction preview and an optimistic persistence update:

| Mechanism              | Responsibility                                           |
| ---------------------- | -------------------------------------------------------- |
| Drag preview           | Displays a temporary local gesture                       |
| Move intention         | Describes the requested domain change                    |
| Optimistic persistence | Displays a change while server confirmation is pending   |
| Reconciliation         | Updates local state according to accepted shared changes |

Keeping those responsibilities separate makes their failure modes easier to identify.

I discuss cache-level optimistic updates and rollback limitations in a separate [React Kanban case study](/posts/optimistic-kanban-updates).

For related persistence concerns in Turistar, see [when the event version was current but the snapshot wasn't](/posts/event-version-and-stale-snapshot).

## Design collaborative interactions around operations

The January implementation established a useful boundary between temporary drag positions and persisted changes.

Its limitation was treating the final local draft as a replacement for shared state that could change during the gesture.

The September implementation retained the interaction boundary while changing the data contract. It projects an ID-based move over the latest itinerary and publishes that move instead of a complete replacement document.

For collaborative drag-and-drop interfaces, the central decisions are what the preview owns, when a change becomes persistent, and how to represent the user's intention when shared data changes.

A local preview can keep an interaction responsive. An operation-based commit can preserve unrelated remote changes. Neither requires the application to treat a temporary visual representation as the authoritative next state of the entire document.
