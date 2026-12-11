---
title: "Avoiding Duplicate Authorization Queries in tRPC Batches"
description: How request-scoped promise memoization reduced duplicate database queries in tRPC batch requests while preserving multi-tenant authorization boundaries.
date: 2026-12-09
tags: tRPC, TypeScript, Authorization, Performance, Caching
project: lawflow
---

Batching several tRPC procedures into one HTTP request reduces the number of network requests between the client and server. It does not automatically deduplicate database queries executed by those procedures.

In LawFlow, a multi-tenant CRM, each protected procedure independently resolved the authenticated user's workspace. A single batched request could therefore execute the same membership lookup four to six times.

I reduced that to one lookup per successful batch by memoizing the in-flight promise in the request context. The isolated measurement showed approximately 80% fewer membership queries in the tested scenario.

The procedures were already concurrent, so the measurement did not establish a latency improvement. The optimization removed duplicate database work without introducing an authorization cache shared across HTTP requests.

## Why tRPC batching does not deduplicate database queries

The tRPC HTTP batch link allows multiple procedures to share one HTTP request. Those procedures also share the request context, but each can execute its own database operations.

:::source{title="tRPC — HTTP Batch Link" href="https://trpc.io/docs/client/links/httpBatchLink" meta="trpc.io · client links" action="Read the batching docs"}
:::

The resulting lifecycle is:

:::figure{label="FIG. 01" meta="LAWFLOW / REQUEST LIFECYCLE" caption="Each HTTP request owns an independent workspace promise. Procedures reuse the lookup only within that request." width="full"}
<svg viewBox="0 0 660 272" role="img" aria-labelledby="fig-request-lifecycle">
  <title id="fig-request-lifecycle">Two independent HTTP request contexts. Request A shares one workspace promise across three procedures. Request B creates its own promise and performs a new membership lookup.</title>
  <defs>
    <marker id="fig-lifecycle-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0 L8 4 L0 8" fill="none" stroke-width="1.5" class="stroke-faint"/>
    </marker>
    <marker id="fig-lifecycle-arrow-accent" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0 0 L8 4 L0 8" fill="none" stroke-width="1.5" class="stroke-accent"/>
    </marker>
  </defs>
  <g class="font-body" text-anchor="middle">
    <rect x="8" y="6" width="644" height="116" rx="6" fill="none" stroke-dasharray="4 4" class="stroke-border"/>
    <text x="20" y="25" font-size="11.5" text-anchor="start" class="fill-foreground">HTTP request A</text>
    <text x="640" y="25" font-size="10" text-anchor="end" class="fill-muted">Context A</text>
    <rect x="24" y="44" width="160" height="17" rx="3" class="fill-surface-2 stroke-border"/>
    <text x="104" y="56" font-size="9.5" class="fill-foreground">Procedure 1</text>
    <rect x="24" y="64" width="160" height="17" rx="3" class="fill-surface-2 stroke-border"/>
    <text x="104" y="76" font-size="9.5" class="fill-foreground">Procedure 2</text>
    <rect x="24" y="84" width="160" height="17" rx="3" class="fill-surface-2 stroke-border"/>
    <text x="104" y="96" font-size="9.5" class="fill-foreground">Procedure 3</text>
    <path d="M184 52.5 H214 V92.5 H184 M184 72.5 H236" fill="none" marker-end="url(#fig-lifecycle-arrow)" class="stroke-faint"/>
    <text x="214" y="43" font-size="9" class="font-mono fill-muted">getId()</text>
    <rect x="238" y="49" width="170" height="47" rx="4" class="fill-accent/7 stroke-accent"/>
    <text x="323" y="68" font-size="10.5" class="fill-accent">Workspace</text>
    <text x="323" y="83" font-size="10.5" class="fill-accent">promise A</text>
    <path d="M409 72.5 H428" fill="none" marker-end="url(#fig-lifecycle-arrow-accent)" class="stroke-accent"/>
    <rect x="430" y="49" width="206" height="47" rx="4" class="fill-surface-2 stroke-border"/>
    <text x="533" y="68" font-size="10" class="fill-foreground">Membership</text>
    <text x="533" y="83" font-size="10" class="fill-muted">lookup ×1</text>
    <path d="M8 135 H250 M410 135 H652" fill="none" stroke-dasharray="3 4" class="stroke-border"/>
    <text x="330" y="139" font-size="10" class="fill-muted">No shared cache</text>
    <g transform="translate(0 144)">
      <rect x="8" y="6" width="644" height="116" rx="6" fill="none" stroke-dasharray="4 4" class="stroke-border"/>
      <text x="20" y="25" font-size="11.5" text-anchor="start" class="fill-foreground">HTTP request B</text>
      <text x="640" y="25" font-size="10" text-anchor="end" class="fill-muted">Context B</text>
      <rect x="24" y="64" width="160" height="17" rx="3" class="fill-surface-2 stroke-border"/>
      <text x="104" y="76" font-size="9.5" class="fill-foreground">Procedure 1</text>
      <path d="M184 72.5 H236" fill="none" marker-end="url(#fig-lifecycle-arrow)" class="stroke-faint"/>
      <text x="210" y="64" font-size="9" class="font-mono fill-muted">getId()</text>
      <rect x="238" y="49" width="170" height="47" rx="4" class="fill-accent/7 stroke-accent"/>
      <text x="323" y="68" font-size="10.5" class="fill-accent">Workspace</text>
      <text x="323" y="83" font-size="10.5" class="fill-accent">promise B</text>
      <path d="M409 72.5 H428" fill="none" marker-end="url(#fig-lifecycle-arrow-accent)" class="stroke-accent"/>
      <rect x="430" y="49" width="206" height="47" rx="4" class="fill-surface-2 stroke-border"/>
      <text x="533" y="68" font-size="10" class="fill-foreground">Membership</text>
      <text x="533" y="83" font-size="10" class="fill-muted">lookup ×1</text>
    </g>
  </g>
</svg>
:::

Procedures share the result within a request. Separate HTTP requests do not share the cached promise.

Each procedure needs an authorized workspace ID before accessing tenant data. Without a shared resolution mechanism, all three can query the same membership independently.

When procedures share the same authenticated identity and authorization scope, they can reuse the workspace lookup through request-scoped memoization.

## Why caching the resolved value is not enough

A conventional cache stores a value after an asynchronous operation completes.

```ts
let cachedId: string | undefined;

async function getId(): Promise<string> {
  if (cachedId === undefined) {
    cachedId = await resolveWorkspaceId();
  }

  return cachedId;
}
```

This works for sequential calls. It does not deduplicate concurrent calls that arrive before the first lookup resolves.

```text
Procedure A: cache empty → starts query
Procedure B: cache empty → starts query
Procedure C: cache empty → starts query

Query A resolves → cache populated
Query B resolves
Query C resolves
```

All three procedures observe an empty cache while the first query is still pending.

:::comparison{label="Cache granularity" left-title="Cached value" left="Sequential calls reuse the value. Concurrent calls can still observe an empty cache and start duplicate queries." right-title="Cached promise" right="The first caller stores the pending operation immediately, so concurrent callers await the same result."}
:::

Caching the promise instead of the resolved value closes that window. The first caller starts the lookup and stores its promise immediately. Subsequent callers await the same operation.

:::figure{label="FIG. 02" meta="LAWFLOW / REQUESTS" caption="Concurrent procedures await one shared promise, so the batch performs a single membership query."}
<svg viewBox="0 0 360 320" role="img" aria-labelledby="fig-shared-promise">
  <title id="fig-shared-promise">Procedures A, B and C await one shared workspace promise, which performs one membership query, and all three receive that result.</title>
  <defs>
    <marker id="fig-shared-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0 0 L8 4 L0 8" fill="none" stroke-width="1.5" class="stroke-faint"/>
    </marker>
    <marker id="fig-shared-arrow-accent" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0 0 L8 4 L0 8" fill="none" stroke-width="1.5" class="stroke-accent"/>
    </marker>
  </defs>
  <g class="font-body" font-size="13" text-anchor="middle">
    <rect x="85" y="14" width="160" height="38" rx="5" class="fill-surface-2 stroke-border"/>
    <text x="165" y="38" class="fill-foreground">Procedure A</text>
    <rect x="85" y="62" width="160" height="38" rx="5" class="fill-surface-2 stroke-border"/>
    <text x="165" y="86" class="fill-foreground">Procedure B</text>
    <rect x="85" y="110" width="160" height="38" rx="5" class="fill-surface-2 stroke-border"/>
    <text x="165" y="134" class="fill-foreground">Procedure C</text>
    <path d="M245 33 H320 M245 81 H320 M245 129 H320 M320 33 V195 H307" fill="none" marker-end="url(#fig-shared-arrow)" class="stroke-faint"/>
    <text x="326" y="150" font-size="10" text-anchor="start" transform="rotate(90 326 150)" class="fill-muted">await</text>
    <rect x="50" y="170" width="256" height="50" rx="5" class="fill-accent/7 stroke-accent"/>
    <text x="178" y="192" class="fill-accent">Shared promise</text>
    <text x="178" y="208" font-size="10.5" class="fill-muted">pending or fulfilled</text>
    <path d="M178 220 V250" fill="none" marker-end="url(#fig-shared-arrow-accent)" class="stroke-accent"/>
    <text x="194" y="240" font-size="10" text-anchor="start" class="fill-accent">×1</text>
    <rect x="73" y="252" width="210" height="50" rx="5" class="fill-surface-2 stroke-border"/>
    <text x="178" y="274" class="fill-foreground">Membership query</text>
    <text x="178" y="290" font-size="10.5" class="font-mono fill-muted">workspace_members</text>
    <path d="M73 277 H30 V33 H84" fill="none" stroke-dasharray="3 4" marker-end="url(#fig-shared-arrow)" class="stroke-faint"/>
    <text x="24" y="170" font-size="10" transform="rotate(-90 24 170)" class="fill-muted">shared result</text>
  </g>
</svg>
:::

:::decision{title="Memoize the promise, not the resolved value."}
The promise represents both the pending operation and its eventual result, so concurrent callers never observe an empty cache.
:::

## Implement request-scoped promise memoization

The implementation in LawFlow uses a workspace context created for each HTTP request.

The following simplified TypeScript example illustrates the mechanism, including the location and lifetime of the cached promise.

```ts
export function createWorkspaceContext(
  resolveWorkspaceId: () => Promise<string>,
) {
  let cached: Promise<string> | undefined;

  function getId(): Promise<string> {
    if (cached === undefined) {
      cached = resolveWorkspaceId().catch((error) => {
        cached = undefined;
        throw error;
      });
    }

    return cached;
  }

  return { getId };
}
```

The `cached` variable belongs to the closure created by `createWorkspaceContext`. Each invocation creates an independent cache.

The first call to `getId()` starts the membership lookup. Other calls receive the same promise, whether it is still pending or already fulfilled.

There is no separate state for a pending lookup and a resolved value. The promise represents both.

The `catch` handler clears the cached promise if the lookup rejects. Without this step, subsequent calls in the same request would continue receiving the same rejected promise.

Clearing the cache permits a later caller to retry. It does not automatically retry the operation or convert an authorization failure into a successful result.

## Integrate the cache into the tRPC context

The location of the cache matters as much as the memoization mechanism.

A module-level variable could survive across HTTP requests and expose a workspace ID resolved for a different user. The workspace context must instead be created inside the request context factory.

In simplified form, the integration looks like this:

```ts
export function createContext({ req }: { req: Request }) {
  return {
    workspace: createWorkspaceContext(() => resolveAuthorizedWorkspace(req)),
  };
}
```

Here, `resolveAuthorizedWorkspace` represents the server-side authentication and membership resolution path. It must establish the authenticated identity and validate workspace membership before returning an ID.

A protected procedure can then use the workspace context:

```ts
const list = protectedProcedure.query(async ({ ctx }) => {
  const workspaceId = await ctx.workspace.getId();

  return listLeads(workspaceId);
});
```

These examples illustrate the integration rather than reproduce the application's complete authentication middleware and context types.

In LawFlow, authentication is enforced downstream from context creation. The workspace resolver therefore reads the authenticated user ID lazily, when `getId()` runs.

This also avoids performing a membership query merely because a context was created. Public procedures and procedures that do not need workspace access do not need to trigger the lookup.

The resulting lifecycle is:

```text
HTTP request A
  ├─ Create context A
  │    └─ Create workspace cache A
  ├─ Procedure 1 → getId()
  ├─ Procedure 2 → getId()
  └─ Procedure 3 → getId()

       One successful membership lookup

HTTP request B
  ├─ Create context B
  │    └─ Create workspace cache B
  └─ Procedure 1 → getId()

       New membership lookup
```

Procedures share the result within a request. Separate HTTP requests do not share the cached promise.

## Why authorization data should not use an arbitrary TTL

Workspace membership determines which tenant data a user can access.

An invitation, membership removal, or other authorization change can alter the correct result. A cache shared across HTTP requests would require an explicit policy for handling those changes.

I considered three approaches:

| Approach                              | Benefit                                     | Limitation                                                |
| ------------------------------------- | ------------------------------------------- | --------------------------------------------------------- |
| Resolve membership in every procedure | No shared membership cache                  | Repeats identical database queries                        |
| Cache across requests with a TTL      | Can reduce queries across multiple requests | Requires identity-aware cache keys and invalidation rules |
| Memoize within the request            | Deduplicates concurrent lookups             | Does not reuse results across requests                    |

I chose request-scoped memoization because it addressed the measured duplication without extending the lifetime of authorization data beyond the request.

The next HTTP request performs a new membership lookup. It does not reuse the previous request's result.

This provides a request-level view of membership, not a real-time authorization guarantee. A membership change during an in-flight request does not automatically invalidate a result that the request has already resolved.

A request-scoped cache also does not replace authorization.

A workspace ID supplied by the client identifies a requested resource. It does not establish that the authenticated user can access it.

The LawFlow implementation distinguishes missing authentication, missing workspace membership, and data-access failures rather than falling back to a client-provided workspace ID.

If a request can resolve multiple users or workspace scopes, a single cached promise may no longer be appropriate. The memoization key must account for every input that can change the authorization result.

## Promise memoization versus DataLoader

DataLoader addresses a related problem: repeated and overlapping data lookups within a request.

Both approaches can deduplicate asynchronous operations, but they serve different lookup patterns.

| Approach                           | Appropriate use                                                                               |
| ---------------------------------- | --------------------------------------------------------------------------------------------- |
| Request-scoped promise memoization | Several consumers need the same asynchronous result                                           |
| DataLoader                         | Consumers request multiple entities by key, with opportunities for batching and deduplication |
| Eager context resolution           | Nearly every request requires the same data before procedure execution                        |

The workspace lookup in LawFlow has one expected result per authenticated request. It does not require grouping multiple entity IDs into a batched database query.

A memoized promise is sufficient for that requirement and avoids introducing another abstraction.

Resolving the workspace eagerly during context creation would also prevent repeated lookups. However, it would execute the query before knowing whether any procedure needs workspace access.

Lazy resolution preserves both properties: the lookup runs only when needed, and concurrent consumers share its result.

## Test deduplication, request isolation, and rejected promises

A request-scoped cache has three behaviors worth testing independently:

- Concurrent callers share one lookup.
- A new request context performs a new lookup.
- A rejected promise does not remain cached for subsequent calls.

The following illustrative Vitest examples exercise the simplified workspace context shown above. They demonstrate the expected behavior of the pattern rather than reproduce the original LawFlow test suite.

```ts
import { describe, expect, it, vi } from "vitest";
import { createWorkspaceContext } from "./workspaceContext";

describe("request-scoped workspace resolution", () => {
  it("shares one lookup between concurrent callers", async () => {
    const resolve = vi.fn(async () => "workspace-1");
    const workspace = createWorkspaceContext(resolve);

    const first = workspace.getId();
    const second = workspace.getId();
    const third = workspace.getId();

    expect(first).toBe(second);
    expect(second).toBe(third);

    await expect(Promise.all([first, second, third])).resolves.toEqual([
      "workspace-1",
      "workspace-1",
      "workspace-1",
    ]);

    expect(resolve).toHaveBeenCalledTimes(1);
  });

  it("does not share results across request contexts", async () => {
    const resolve = vi
      .fn<() => Promise<string>>()
      .mockResolvedValueOnce("workspace-1")
      .mockResolvedValueOnce("workspace-2");

    const firstRequest = createWorkspaceContext(resolve);
    const secondRequest = createWorkspaceContext(resolve);

    await expect(firstRequest.getId()).resolves.toBe("workspace-1");

    await expect(secondRequest.getId()).resolves.toBe("workspace-2");

    expect(resolve).toHaveBeenCalledTimes(2);
  });

  it("allows a new lookup after rejection", async () => {
    const resolve = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error("Lookup failed"))
      .mockResolvedValueOnce("workspace-1");

    const workspace = createWorkspaceContext(resolve);

    await expect(workspace.getId()).rejects.toThrow("Lookup failed");

    await expect(workspace.getId()).resolves.toBe("workspace-1");

    expect(resolve).toHaveBeenCalledTimes(2);
  });
});
```

These unit tests verify the memoization mechanism and its instance boundaries.

An integration test would additionally need to exercise the actual tRPC HTTP adapter with several protected procedures in one batch, count membership queries, and repeat the operation in a separate request.

That distinction matters. Testing the context factory alone does not establish that the application creates and shares it at the correct HTTP request boundary.

## Measure database work separately from response latency

I measured the original change in June 2026 in an isolated environment, counting queries against the `workspace_members` table for batched HTTP requests.

:::benchmark{label="Benchmark / LawFlow" before="~4–6" after="1" note="Membership queries per tested batch · ~75–83% fewer queries · duplicate lookups ~3–5 → 0 · no cache shared across HTTP requests · isolated environment, June 2026"}
:::

The improvement depends on the number of procedures that require workspace resolution.

A batch containing four such procedures can avoid three repeated queries. A batch containing six can avoid five. A request containing only one protected procedure has no duplicate lookup to remove.

The procedures were already executing concurrently before the optimization. As a result, reducing the query count from five to one does not imply that the request becomes five times faster.

The measurement establishes a reduction in repeated membership queries under the tested conditions. It does not establish lower production latency, improved database throughput, or reduced infrastructure costs.

Those outcomes would require separate measurements under a defined workload.

## Keep the optimization independent of application bootstrap

The first implementation was introduced alongside a larger server-side bootstrap change. It was later reverted with that broader change.

I reintroduced workspace memoization separately because it addressed an independent problem: repeated authorization queries within a request.

The decision did not depend on changing how the application loaded its initial dashboard data.

Keeping the optimization inside the workspace context made its lifetime, authorization boundary, and failure behavior easier to reason about.

## When request-scoped promise memoization is useful

This pattern applies when several operations within one request need the same asynchronous result and can safely share that result for the lifetime of the request.

Examples include resolving tenant membership, loading an authenticated user's profile, or retrieving request-specific configuration.

Before applying it, establish whether the consumers share the same identity, inputs, and authorization scope. Decide how rejected promises should behave and whether the underlying data can safely remain unchanged for the duration of the request.

In LawFlow, those conditions allowed several protected tRPC procedures to share one membership lookup without creating a cross-request authorization cache.

HTTP batching reduced network requests between the client and server. Request-scoped promise memoization addressed the duplicate database work that batching alone did not remove.

## References

- [tRPC — Context](https://trpc.io/docs/server/context)
- [tRPC — HTTP Batch Link](https://trpc.io/docs/client/links/httpBatchLink)
- [Promise Memoization — Jon Mellman](https://www.jonmellman.com/posts/promise-memoization/)
- [DataLoader](https://github.com/graphql/dataloader)
