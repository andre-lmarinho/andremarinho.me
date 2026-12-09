---
title: "Building a Self-Resetting SaaS Demo with Supabase and PostgreSQL"
description: How Turistar implements an interactive SaaS demo using a shared account, on-demand data restoration, PostgreSQL row locks, and protected seed data without a background scheduler.
date: 2026-10-15
tags: PostgreSQL, Supabase, Authentication, Product Engineering, Architecture
project: turistar
---

An interactive SaaS demo needs more than a shared login and a set of example records. Visitors can modify or delete those records, leaving the next visitor with an incomplete product experience.

In [Turistar](/projects/turistar), a collaborative travel planner, I wanted visitors to explore the actual application rather than a separate demonstration interface.

The demo signs visitors into a shared authenticated account. They can move activities, edit budgets, create trips, and delete existing examples through the same application flows available to regular users.

To keep the examples usable, I implemented an on-demand restoration mechanism in PostgreSQL. When the demo account opens its dashboard, the application requests a reset if at least an hour has passed since the previous restoration.

There is no cron job, background worker, or scheduled reset service.

You can [open the Turistar login page and use its demo button](https://turistar.me/login). Changes are shared with other demo visitors and are temporary.

## Choose an architecture for the interactive demo

There are several ways to provide an interactive product demonstration.

| Approach                            | Benefit                                    | Trade-off                                |
| ----------------------------------- | ------------------------------------------ | ---------------------------------------- |
| Read-only demonstration             | Stable example data                        | Visitors cannot explore write operations |
| Separate demo application           | Isolation from the main product            | Another implementation to maintain       |
| Temporary account per visitor       | Independent visitor state                  | Account provisioning and cleanup         |
| Shared account with scheduled reset | Reuses the existing application            | Requires scheduled maintenance           |
| Shared account with on-demand reset | Reuses the application without a scheduler | Visitors share state between resets      |

Turistar uses the last approach.

The login and signup screens provide a demo entry point. Their sign-in helper authenticates the shared account through the application's existing authentication flow.

Visitors use the same itinerary editor, budget operations, and authorization mechanisms as regular users.

The trade-off is shared state. Two visitors can modify the same itinerary and see each other's changes.

A shared account is appropriate only when visitors understand that their changes are temporary and that the account is not a private workspace.

The [demo feature documentation](https://github.com/andre-lmarinho/turistar/blob/d442fc13e62347d8e49a59e1173f6c8b7298288f/src/features/demo/README.md) describes the authentication and restoration flows.

## Reset demo data on demand instead of using a cron job

A scheduled reset runs according to time, regardless of whether anyone is using the demonstration.

Turistar does not require the examples to reset at an exact time. It needs them to return to their baseline when someone enters the demo after the reset interval has elapsed.

That difference allows the dashboard entry request to trigger the maintenance check:

```text
Visitor signs into the demo account
  → Open dashboard
  → Request demo restoration
  → PostgreSQL checks reset eligibility
       → Restore baseline if eligible
       → Otherwise leave data unchanged
  → Load dashboard
```

The server calls `resetDemoIfStale`, which invokes the `maybe_reset_demo` database function through a repository.

The database owns the reset interval, the restoration procedure, and the timestamp of the previous reset.

The application does not need to maintain an independent timer or coordinate reset requests across server instances.

The one-hour interval is a minimum eligibility interval, not a scheduled execution time.

| Previous reset | Dashboard entry     | Result                   |
| -------------- | ------------------- | ------------------------ |
| 10:00          | 10:30               | Skip restoration         |
| 10:00          | 11:05               | Eligible for restoration |
| 10:00          | No subsequent entry | No restoration runs      |

An already-open session can remain active beyond the interval without triggering a reset.

There is also no dirty-check. After the interval expires, the function can restore the examples even if no visitor modified them.

This design prioritizes a simple maintenance trigger over exact reset timing.

## Serialize concurrent reset requests in PostgreSQL

Several visitors can open the dashboard at approximately the same time.

If each application request independently checked the previous reset timestamp and then started restoration, multiple requests could conclude that the demo was eligible.

I moved that decision behind a PostgreSQL row lock.

The [restoration function](https://github.com/andre-lmarinho/turistar/blob/d442fc13e62347d8e49a59e1173f6c8b7298288f/supabase/migrations/20261014095433_restore_demo_examples.sql) first ensures that a shared bookkeeping row exists:

```sql
insert into public.demo_reset_state (id, last_reset_at)
values (true, 'epoch'::timestamptz)
on conflict (id) do nothing;
```

It then locks that row before evaluating the reset interval:

```sql
select r.last_reset_at into last_reset
from public.demo_reset_state r
where r.id = true
for update;

if last_reset > now() - interval '1 hour' then
  return false;
end if;
```

Concurrent restoration requests contend for the same row.

For example, when two visitors enter after the reset interval has expired:

```text
Request A                 Request B
---------                 ---------
Acquire row lock          Wait for row lock
Check reset interval
Restore examples
Update reset timestamp
Commit                    Acquire row lock
                          Read updated timestamp
                          Skip restoration
```

The timestamp check occurs after acquiring the lock. This prevents the competing request from making its decision based on the previous reset timestamp.

The function also locks existing example snapshots in the same order as the itinerary writer before restoring the plans.

That lock ordering helps coordinate restoration with the application's existing persistence flow.

Serializing resets does not isolate visitors from each other or prevent every concurrent modification to demo data. It specifically coordinates competing restoration operations.

See PostgreSQL's [explicit locking documentation](https://www.postgresql.org/docs/current/explicit-locking.html) for the underlying row-lock semantics.

## Restore the complete demo dataset, not just individual records

A useful product demonstration consists of related data.

In Turistar, restoring only the itinerary JSON would not recover a deleted trip, its original URL, its budget, or the memberships required to access it.

The saved baseline includes plan metadata, itinerary snapshots, and budget entries.

The reset restores the relationships that make each example usable:

| Data               | Restoration behavior                                             |
| ------------------ | ---------------------------------------------------------------- |
| Plan identity      | Preserve the original plan ID                                    |
| Public slug        | Restore the original shared URL                                  |
| Plan metadata      | Restore titles, destinations, coordinates, and cover images      |
| Itinerary snapshot | Restore the saved content and version                            |
| Budget entries     | Replace edited expenses with baseline values                     |
| Membership         | Restore the demo account's owner membership                      |
| Event history      | Remove events associated with the previous demo state            |
| Extra demo plans   | Remove plans created under the demo account outside the baseline |
| Demo profile       | Restore its original display identity                            |

The original plan ID and public slug are particularly important.

A demonstration link should remain useful even after a previous visitor deletes the example it references.

The function uses an insert with conflict handling to recreate missing plans or restore existing ones.

It also checks whether any baseline plan currently belongs to another account. If that condition is detected, the restoration fails rather than proceeding with the ownership mismatch.

The reset runs inside one database function. Its data modifications and reset timestamp update participate in the same transaction.

If an operation raises an unhandled database error, the transaction does not retain a partially completed restoration.

This keeps the saved baseline separate from the mutable data visitors interact with.

## Keep demonstration dates relevant

Static example dates eventually become outdated.

A travel planner should demonstrate both ongoing and upcoming trips. A trip dated several years in the past is less useful for exploring those features.

Turistar maintains relative start dates for two curated examples:

| Example | Start date         |
| ------- | ------------------ |
| Rome    | Yesterday          |
| Boipeba | 30 days from today |

The baseline stores a relative start offset. During restoration, the database calculates the current date in the application's business time zone:

```sql
today date := (now() at time zone 'America/Bahia')::date;
```

It then calculates the new start date:

```sql
start_day := today + (b.plan->>'start_offset_days')::integer;
```

The function shifts the itinerary's day identifiers and labels while preserving the relative spacing between its days.

Activity IDs and activity content remain unchanged.

The restored plan's start and end dates are derived from the resulting calendar so that the plan metadata and itinerary agree.

This avoids a maintenance task that would otherwise require periodically editing demonstration content.

It also illustrates a useful distinction between static seed data and a reusable demo baseline. The baseline preserves the example's structure, while restoration can adapt selected values to the current environment.

## Protect demo maintenance data with Supabase authorization

The demo account needs permission to modify its own product data. It must not have permission to modify the baseline used to restore that data.

The maintenance tables therefore have Row-Level Security enabled and direct privileges revoked from visitor roles:

```sql
alter table public.demo_baseline
enable row level security;

alter table public.demo_reset_state
enable row level security;

revoke all on
  public.demo_baseline,
  public.demo_reset_state
from anon, authenticated;
```

Without this separation, a visitor could replace the saved examples or manipulate the timestamp that controls restoration eligibility.

The database function uses `SECURITY DEFINER`, an empty `search_path`, and qualified table names:

```sql
create or replace function public.maybe_reset_demo()
returns boolean
language plpgsql
security definer
set search_path = ''
```

Because the function runs with its owner's privileges, it must establish which callers are allowed to perform restoration.

The implementation resolves the demo identity and checks the authenticated caller inside the function.

It allows the demo identity to restore its own examples and permits the defined database maintenance roles to run restoration during setup.

Another authenticated account cannot initiate a restoration merely by invoking the RPC.

Anonymous execution is also restricted.

This separates two kinds of access:

- Product permissions allow the demo account to explore ordinary application operations.
- Maintenance permissions protect the baseline and control its restoration.

A shared demo account also requires a broader security review. Operations involving billing, account ownership, credentials, external integrations, and real-world side effects may need separate restrictions.

The restoration mechanism does not establish that every application feature is appropriate for unrestricted demo use.

See the Supabase documentation on [database functions](https://supabase.com/docs/guides/database/functions) and [Row-Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security).

## Keep the dashboard available when restoration fails

The [server-side reset helper](https://github.com/andre-lmarinho/turistar/blob/d442fc13e62347d8e49a59e1173f6c8b7298288f/src/features/demo/lib/resetDemoIfStale.ts) treats restoration as best-effort maintenance:

```ts
export async function resetDemoIfStale(): Promise<void> {
  try {
    await new DemoRepository(createSupabaseServerClient()).resetIfStale();
  } catch {
    // Reset is best-effort on dashboard entry.
  }
}
```

The excerpt preserves the historical behavior while shortening its comments.

If restoration fails, the dashboard continues loading.

This is a deliberate availability decision. A modified example is less desirable than the curated baseline, but blocking the entire demonstration would also prevent the visitor from exploring the product.

The trade-off is that maintenance failures can remain unnoticed until another entry attempts restoration. The historical helper does not report the failure.

For a demonstration with stricter availability requirements, I would add failure reporting and evaluate whether restoration should remain on the dashboard's critical path.

The current implementation does not provide scheduled recovery or automatic refresh of already-open sessions.

## Verify restoration with database integration tests

The restoration mechanism modifies several related tables and executes through a privileged database function.

Mocking the repository would not establish that its authorization rules, transaction behavior, and database operations work together.

The [integration tests](https://github.com/andre-lmarinho/turistar/blob/d442fc13e62347d8e49a59e1173f6c8b7298288f/src/features/demo/repositories/DemoRepository.integration-test.ts) exercise the function against a local Supabase database.

They cover several failure modes:

| Scenario                                   | Expected result checked by the tests  |
| ------------------------------------------ | ------------------------------------- |
| An example was deleted                     | Restore its original identity and URL |
| An itinerary or budget was edited          | Restore baseline content              |
| A visitor created an extra trip            | Remove that demo-owned trip           |
| The demo profile was modified              | Restore the original profile          |
| Another account calls the function         | Do not restore the demo               |
| An anonymous caller attempts restoration   | Deny execution                        |
| A visitor accesses maintenance tables      | Deny access                           |
| Two reset requests run concurrently        | Exactly one performs restoration      |
| A baseline plan belongs to another account | Reject restoration                    |
| Another account has unrelated plans        | Preserve those plans and snapshots    |

The concurrent-reset test sends two RPC requests together:

```ts
const results = await Promise.all([
  demo.rpc("maybe_reset_demo"),
  demo.rpc("maybe_reset_demo"),
]);

expect(results.map(({ error }) => error)).toEqual([null, null]);

expect(results.map(({ data }) => data).sort()).toEqual([false, true]);
```

It also checks that a subsequent request within the reset interval returns `false` without changing the reset timestamp.

The tests cover the restoration procedure and specific database access boundaries. They do not establish isolation between individual visitors sharing the same authenticated identity.

To run the suite against a disposable local Supabase stack:

```sh
pnpm test:integration src/features/demo/repositories/DemoRepository.integration-test.ts
```

The suite modifies seeded examples and restores them during cleanup. It should not be run against production demo data.

## When an on-demand demo reset is appropriate

A shared demonstration with on-demand restoration is useful when:

- Visitors need to explore real application operations.
- Example data can be restored without affecting regular accounts.
- Temporary changes and shared state are acceptable.
- The demonstration does not require exact reset times.
- A restoration check on entry fits the application's loading path.

A scheduled reset becomes more appropriate when the data must return to a baseline independently of visitor activity.

Temporary accounts or isolated environments become more appropriate when each visitor needs private state or when shared operations create unacceptable interference.

Turistar's restoration mechanism avoids a separate demonstration application and background scheduler while retaining the existing product experience.

The important decision was not merely how often to reset the data. It was defining what must be restored, who can trigger restoration, how concurrent requests are coordinated, and which failures should block access.

A useful interactive demo needs a reproducible starting state and an explicit maintenance boundary. It does not necessarily need a separate application or a scheduled job.

## References

- [Turistar — Demo feature documentation](https://github.com/andre-lmarinho/turistar/blob/d442fc13e62347d8e49a59e1173f6c8b7298288f/src/features/demo/README.md)
- [PostgreSQL — Explicit Locking](https://www.postgresql.org/docs/current/explicit-locking.html)
- [PostgreSQL — Transactions](https://www.postgresql.org/docs/current/tutorial-transactions.html)
- [Supabase — Database Functions](https://supabase.com/docs/guides/database/functions)
- [Supabase — Row-Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
