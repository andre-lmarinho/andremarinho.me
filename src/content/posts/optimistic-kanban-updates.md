---
title: "Optimistic Kanban Updates with TanStack Query: Rollback and Refetch"
description: How optimistic updates reduced Kanban drag-and-drop feedback from 350–700 ms to under 16 ms in a React CRM, with cache rollback, server reconciliation, and concurrent mutation limitations.
date: 2026-11-25
tags: React, TanStack Query, Optimistic Updates, State Management, Performance
project: lawflow
---

Moving a card between Kanban columns should feel immediate, even when saving the change requires a network request.

In LawFlow, a multi-tenant CRM, the board originally waited for a stage mutation and a subsequent refetch before displaying a dropped card in its new column. In an isolated test, visual feedback took approximately 350–700 ms.

I replaced that sequence with an optimistic cache update using TanStack Query and tRPC. The same type of measurement recorded less than 16 ms from drop to repaint.

The server still processes the mutation and the reconciliation refetch. The improvement comes from removing network round trips from the visual feedback path.

That change also introduces a consistency problem: the interface displays a state that the server has not yet confirmed. Failed requests, overlapping mutations, and changes that require user confirmation need separate handling.

## Remove network requests from the visual feedback path

The original interaction depended on two sequential network round trips before the card appeared in its new column.

Neither request was necessary to display the user's intended move.

The client already knew which card had moved and its destination stage. It could update the cached data immediately and let the server validate the change afterward.

The difference is the path that produces the repaint:

:::figure{label="FIG. 01" meta="LAWFLOW / FEEDBACK PATH" caption="The original path waited for a mutation and a refetch before repainting. The optimistic path repaints from the cache and reconciles with the server afterward." width="full"}
<svg viewBox="0 0 660 336" role="img" aria-labelledby="fig-optimistic-path">
  <title id="fig-optimistic-path">The original Kanban path runs drop, mutation, response, refetch, response, cache update and repaint in sequence, taking about 350 to 700 milliseconds. The optimistic path runs drop, cancel, snapshot, cache update and repaint in under 16 milliseconds, while mutation and reconciliation continue separately.</title>
  <defs>
    <marker id="fig-optimistic-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0 L8 4 L0 8" fill="none" stroke-width="1.5" class="stroke-faint"/>
    </marker>
    <marker id="fig-optimistic-arrow-accent" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0 L8 4 L0 8" fill="none" stroke-width="1.5" class="stroke-accent"/>
    </marker>
  </defs>
  <g class="font-body" text-anchor="middle">
    <rect x="4" y="4" width="652" height="150" rx="6" fill="none" stroke-dasharray="4 4" class="stroke-border"/>
    <text x="16" y="24" font-size="10" text-anchor="start" class="fill-muted">Waits for the server · ~350–700 ms</text>
    <g class="fill-surface-2 stroke-border">
      <rect x="16" y="40" width="76" height="30" rx="3"/>
      <rect x="108" y="40" width="76" height="30" rx="3"/>
      <rect x="200" y="40" width="76" height="30" rx="3"/>
      <rect x="292" y="40" width="76" height="30" rx="3"/>
      <rect x="384" y="40" width="76" height="30" rx="3"/>
      <rect x="476" y="40" width="76" height="30" rx="3"/>
      <rect x="568" y="40" width="76" height="30" rx="3"/>
    </g>
    <g font-size="9.5" class="fill-foreground">
      <text x="54" y="59">Drop</text>
      <text x="146" y="59">Mutation</text>
      <text x="238" y="59">Response</text>
      <text x="330" y="59">Refetch</text>
      <text x="422" y="59">Response</text>
      <text x="514" y="59">Cache</text>
      <text x="606" y="59">Repaint</text>
    </g>
    <g fill="none" marker-end="url(#fig-optimistic-arrow)" class="stroke-faint">
      <path d="M92 55 H108"/>
      <path d="M184 55 H200"/>
      <path d="M276 55 H292"/>
      <path d="M368 55 H384"/>
      <path d="M460 55 H476"/>
      <path d="M552 55 H568"/>
    </g>
    <path d="M16 100 H644" fill="none" class="stroke-border"/>
    <text x="330" y="118" font-size="9" class="font-mono fill-muted">~350–700 ms</text>

    <rect x="4" y="172" width="652" height="154" rx="6" fill="none" stroke-dasharray="4 4" class="stroke-accent"/>
    <text x="16" y="192" font-size="10" text-anchor="start" class="fill-accent">Optimistic update · &lt;16 ms</text>
    <g class="fill-surface-2 stroke-border">
      <rect x="16" y="208" width="100" height="30" rx="3"/>
      <rect x="176" y="208" width="200" height="30" rx="3"/>
      <rect x="544" y="208" width="100" height="30" rx="3"/>
    </g>
    <g font-size="9.5" class="fill-foreground">
      <text x="66" y="227">Drop</text>
      <text x="276" y="227">Cache update</text>
      <text x="594" y="227">Repaint</text>
    </g>
    <g fill="none" marker-end="url(#fig-optimistic-arrow-accent)" class="stroke-accent">
      <path d="M116 223 H176"/>
      <path d="M376 223 H544"/>
    </g>
    <path d="M16 252 H644" fill="none" class="stroke-border"/>
    <text x="330" y="268" font-size="9" class="font-mono fill-accent">&lt;16 ms</text>
    <rect x="16" y="280" width="628" height="40" rx="4" stroke-dasharray="3 4" class="fill-surface-2 stroke-border"/>
    <text x="330" y="297" font-size="9.5" class="fill-foreground">Mutation → response → rollback or refetch</text>
    <text x="330" y="312" font-size="9" class="fill-muted">Reconciliation continues after repaint</text>
  </g>
</svg>
:::

The cache update no longer waits for the mutation response or the subsequent refetch.

I considered displaying a spinner while the server processed the change. That would communicate progress, but it would preserve the delay in an interaction that rarely failed. An optimistic update was a better fit for this board.

## Implement optimistic cache updates with TanStack Query

The Kanban uses tRPC with TanStack Query to manage server state. The following excerpt preserves the essential operations of the implementation, with application-specific names simplified.

```ts
onMutate: async ({ clientId, newStage }) => {
  await utils.leads.cancel();

  const snapshot = utils.leads.getData();

  utils.leads.setData(undefined, (previous) =>
    previous?.map((client) =>
      client.id === clientId
        ? { ...client, stage: newStage }
        : client,
    ),
  );

  return { snapshot };
},

onError: (_error, _variables, context) => {
  if (context?.snapshot) {
    utils.leads.setData(undefined, context.snapshot);
  }
},

onSettled: () => {
  void utils.leads.invalidate();
},
```

The mutation lifecycle has four responsibilities.

| Operation                | Purpose                                                           |
| ------------------------ | ----------------------------------------------------------------- |
| Cancel the query         | Prevent an existing refetch from overwriting the optimistic state |
| Save a snapshot          | Preserve the cached data before the change                        |
| Update the cache         | Display the card in its destination column                        |
| Roll back and invalidate | Restore data on rejection and reconcile with the server           |

Canceling the query matters because a refetch may have started before the user moved the card. If its response contains the previous stage, it could overwrite the optimistic update.

The snapshot provides a recovery point when the mutation rejects. The invalidation then allows active queries to refetch the server state.

Because the invalidation is not awaited in this implementation, reconciliation can continue after the mutation lifecycle completes.

The cache remains provisional until the server confirms the change. Authorization, business rules, and persistence still belong to the server.

:::decision{title="Repaint from the intended state; reconcile after the server responds."}
The cache is provisional until confirmation. The mutation and refetch stay on the server path, while authorization and persistence remain server responsibilities.
:::

## Why whole-list rollbacks can break with concurrent mutations

Saving and restoring an entire query result is a straightforward rollback strategy when only one mutation is pending.

With overlapping mutations, the snapshot can contain changes made by other operations. Restoring it may undo more than the failed mutation.

Consider two cards initially in the `New` stage:

| Event                                  | Card A      | Card B      |
| -------------------------------------- | ----------- | ----------- |
| Initial cache                          | New         | New         |
| Move A starts                          | In progress | New         |
| Move B starts                          | In progress | In progress |
| Move A fails and restores its snapshot | New         | New         |

The rollback correctly restores card A. However, it also removes the optimistic update for card B, even though mutation B has not failed.

A subsequent refetch may restore card B if the server has already persisted its change. If mutation B is still pending, the interface may continue displaying an outdated state until another reconciliation occurs.

Invalidation introduces another ordering concern. When one mutation settles, its refetch can return while another mutation remains pending. That response may not include the second optimistic change.

Canceling queries at the start of a mutation helps prevent stale responses already in flight. It does not prevent every refetch that another mutation may initiate later.

These are limitations of the whole-list snapshot strategy. The recorded LawFlow performance test did not validate overlapping mutations or their response ordering.

### Alternatives to whole-list rollback

There are several ways to handle concurrent optimistic changes, depending on the interaction and the server's conflict rules.

| Strategy               | Benefit                                                | Limitation                                          |
| ---------------------- | ------------------------------------------------------ | --------------------------------------------------- |
| Whole-list snapshot    | Simple recovery mechanism                              | Can overwrite unrelated optimistic changes          |
| Item-level rollback    | Preserves changes to other cards                       | Can still overwrite a later change to the same card |
| Mutation serialization | Reduces overlapping operations within a defined scope  | Can delay subsequent changes                        |
| Pending mutation state | Separates provisional changes from fetched server data | Requires explicit ordering and reconciliation rules |

An item-level rollback could restore only the previous stage of the affected card. However, if the user moves that same card again before the first request settles, restoring its previous stage may overwrite the newer move.

Deriving the displayed board from server data and pending mutations is another option. In this model, pending changes can remain visible when a refetch returns. The application must still determine their order and how to resolve conflicting updates.

These alternatives are design options, not implementations validated in LawFlow.

For a board that permits rapid drag-and-drop interactions, the appropriate strategy depends on whether concurrent changes affect independent cards, the same card, or shared ordering data.

## Handle confirmation separately from mutation errors

A rejected request is not the only outcome of a stage change.

The LawFlow mutation can also return a response that requires the user to confirm the operation before it proceeds. This creates a separate interaction state: the interface has displayed the requested change, but the server still needs a decision from the user.

In the implementation I inspected, the confirmation branch reads the cache after the optimistic update and writes that value back before opening the confirmation dialog.

At that point, the cached value already contains the optimistic change. Writing it back does not restore the original snapshot captured by `onMutate`.

The mutation also invalidates the query when it settles, which may reconcile the displayed stage with the server. However, that behavior does not establish that canceling confirmation restores the card immediately under every response ordering.

A confirmation request requires its own state transition. It should distinguish between the requested stage, the last confirmed stage, and the user's final decision.

The isolated performance measurement did not cover confirmation acceptance, cancellation, or overlapping mutations during confirmation.

## Reconcile server state without hiding failures

The implementation invalidates the query after each mutation settles. This preserves a reconciliation path with the server, but it also means every card move still triggers a refetch.

For larger pipelines, the cost of fetching the list remains relevant even when the interface responds immediately.

A possible optimization would be to update the cache from the mutation response rather than refetch the entire query. That requires the response to contain enough authoritative data to reconcile the affected records correctly.

Cross-tab synchronization is a separate concern. Invalidating a query in one browser tab does not automatically update another tab. Other clients need their own refetch or synchronization mechanism.

There is also a user experience limitation in the recorded implementation: a rejected mutation restores the card to its original column without displaying a toast or another explicit error message.

The user sees the correction but may not understand why the move failed. A complete interaction should communicate the failure and, where appropriate, explain whether the user can retry.

## Measuring Kanban interaction latency

I measured the change in June 2026 in an isolated environment, counting frames between dropping a card and its repaint in the destination column.

| Metric                                     |      Before |    After |
| ------------------------------------------ | ----------: | -------: |
| Drop-to-repaint time                       | ~350–700 ms |   <16 ms |
| Network round trips before visual feedback |           2 |        0 |
| Mutation request                           |    Required | Required |
| Reconciliation refetch                     |    Required | Required |

:::benchmark{label="Benchmark / LawFlow" before="~350–700 ms" after="<16 ms" before-label="Mutation + refetch" after-label="Optimistic update" note="Drop-to-repaint, isolated test · two round trips before feedback → none · mutation and reconciliation refetch still required · June 2026"}
:::

The original scenario assumed two sequential round trips to a Supabase instance in São Paulo.

The optimistic update reduced the recorded visual feedback time to approximately one frame. It did not eliminate the network requests or establish a reduction in server processing time, database load, or total mutation latency.

The result also does not establish equivalent performance for every browser, device, or board size.

These are measurements of perceived responsiveness within the tested interaction, rather than end-to-end persistence performance.

## Regression testing optimistic Kanban interactions

A performance test can establish that a card moves immediately. It cannot establish that the board remains consistent when operations fail or complete out of order.

For this implementation, the following scenarios would provide useful regression coverage:

| Scenario                            | Expected behavior                                                                      |
| ----------------------------------- | -------------------------------------------------------------------------------------- |
| Successful move                     | The card appears immediately in its destination and remains there after reconciliation |
| Rejected mutation                   | The card returns to its confirmed stage and the user receives an explanation           |
| Confirmation accepted               | The interface reflects the confirmed server state                                      |
| Confirmation canceled               | The unconfirmed change is removed                                                      |
| Two independent moves, one rejected | The failed move does not undo the other card's valid change                            |
| Consecutive moves of the same card  | An older failure does not overwrite a newer valid move                                 |
| Refetch during a pending mutation   | The response does not incorrectly replace a pending optimistic change                  |

The concurrent scenarios require controlled response ordering to make race conditions reproducible. Testing only the final cache state can miss temporary visual inconsistencies during the interaction.

These scenarios describe the additional coverage I would want. They are not a report of tests completed as part of the original measurement.

## The trade-off between responsiveness and consistency

Optimistic updates reduced LawFlow's measured Kanban feedback from approximately 350–700 ms to less than 16 ms without changing the server's persistence responsibilities.

The implementation demonstrates how to remove network latency from a drag-and-drop interaction using TanStack Query's cache and mutation lifecycle.

Its whole-list rollback remains suitable only when the interaction and mutation ordering make that recovery strategy safe. Boards that allow overlapping changes need explicit rules for preserving pending updates, handling confirmation, and reconciling with the server.

Optimistic updates make the interface responsive by displaying an anticipated state. The reliability of that interaction depends on how the application handles the difference between anticipated and confirmed state.

## References

- [TanStack Query — Optimistic Updates](https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates)
- [TanStack Query — Query Cancellation](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation)
- [TkDodo — Concurrent Optimistic Updates in React Query](https://tkdodo.eu/blog/concurrent-optimistic-updates-in-react-query)
