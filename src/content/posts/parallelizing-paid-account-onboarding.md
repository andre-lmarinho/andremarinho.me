---
title: "Handling Partial Failures in Parallel TypeScript Operations"
description: How to handle partial failures, in-flight promises, and compensating transactions in TypeScript. A payment onboarding case study that reduced median signup time from 5.4 to 4.4 seconds.
date: 2026-11-20
tags: TypeScript, Payments, Performance, Distributed Systems
project: lawflow
---

When parallel asynchronous operations have side effects, the first failure does not necessarily mark the end of the work. A database operation can fail while an external API request continues running. If the error handler starts cleanup before that request settles, it may miss a resource created after the failure.

I encountered this problem while optimizing paid account onboarding in LawFlow, a multi-tenant CRM. By overlapping payment customer creation with local account setup, I reduced the recorded median onboarding time from 5.4 to 4.4 seconds in payment-provider sandbox runs.

The optimization required more than changing the order of the asynchronous operations. It introduced intermediate states that the existing rollback mechanism needed to handle.

## Identify independent operations before introducing concurrency

The original onboarding flow executed six operations in sequence:

```text
User
  → Workspace
    → Membership
      → Payment customer
        → Billing account
          → Subscription
```

However, creating a payment customer required only the billing information supplied during signup. It did not depend on the local user, workspace, or membership records.

The billing account was the first operation that required both the workspace and the external customer ID.

This allowed two branches to run concurrently:

```text
User → Workspace → Membership ─┐
                               ├→ Billing account → Subscription
Payment customer ──────────────┘
```

I separated the billing service into two operations: one that creates the customer through the payment provider and another that persists the billing account locally. The existing composed operation remained available to callers that did not require concurrent execution.

The onboarding flow could then start the external request, complete the local account setup, and wait for the customer ID before persisting the billing account.

The dependency remained intact. The network request simply started earlier.

## Why Promise.all is not enough for rollback

`Promise.all()` rejects when one of its input promises rejects. It does not automatically cancel the remaining operations or reverse their side effects.

Consider an onboarding flow with two concurrent branches:

1. The payment provider starts creating a customer.
2. Local user creation fails.
3. The error handler starts rollback without a customer ID.
4. The payment provider completes its request and creates the customer.

The application has already attempted cleanup, but the external customer now exists without a corresponding local account.

Replacing `Promise.all()` with `Promise.allSettled()` allows the application to wait for both outcomes. However, waiting for completion is only part of the solution. The application must also track which resources were created and determine how to compensate for each successful operation.

This distinction matters whenever concurrent operations write to different systems.

## Track the external promise until it settles

The approach I used starts customer creation before the local account setup, captures its outcome, and waits for that outcome even when the local branch fails.

The following simplified TypeScript example illustrates the orchestration. Application-specific service calls and rollback details are omitted.

```ts
type CustomerResult =
  | { ok: true; customerId: string }
  | { ok: false; error: unknown };

const customerTask: Promise<CustomerResult> =
  createPaymentCustomer(billingData).then(
    (customer) => ({
      ok: true,
      customerId: customer.id,
    }),
    (error) => ({
      ok: false,
      error,
    }),
  );

let customerId: string | undefined;
let billingAccountCreated = false;

try {
  const workspace = await createLocalAccount(input);

  const result = await customerTask;

  if (!result.ok) {
    throw result.error;
  }

  customerId = result.customerId;

  await persistBillingAccount(workspace.id, customerId);
  billingAccountCreated = true;

  return await createSubscription(workspace.id);
} catch (error) {
  const result = await customerTask;

  if (result.ok) {
    customerId = result.customerId;
  }

  await compensate({
    customerId,
    billingAccountCreated,
  });

  throw error;
}
```

Capturing the rejection when the external operation starts serves two purposes:

- A rejection can be handled at the point where the branches join, even if it occurs while local account creation is still running.
- The error handler can recover a customer ID when the external operation succeeds after a local failure.

The promise can be awaited more than once without repeating the API request. Both paths observe the outcome of the same operation.

There is a trade-off. If local account creation fails quickly but the external request is still running, the error handler must wait for that request to settle before it can determine the appropriate compensation.

Concurrency reduces waiting on the successful path. Correct cleanup may require additional waiting on the failure path.

## Compensating transactions across database and API boundaries

A database transaction cannot atomically roll back an HTTP request to a payment provider. External side effects require their own recovery operations, commonly called compensating transactions.

Before the optimization, customer creation and billing account persistence were part of the same operation. Separating them introduced a new intermediate state: an external customer could exist before the local billing account.

The rollback mechanism needed to account for that state.

| State when onboarding fails                             | Compensation                                         |
| ------------------------------------------------------- | ---------------------------------------------------- |
| External customer exists, but no billing account exists | Delete the external customer directly                |
| External customer and billing account exist             | Use the billing-account cleanup operation            |
| Local membership, workspace, or user exists             | Remove the local records in reverse dependency order |

The local cleanup removes the membership before the workspace and the workspace before the user, respecting their foreign-key dependencies.

The billing persistence operation also attempts to delete the newly created customer if its insert fails or if it finds an existing billing account.

The onboarding tests covered the additional rollback states introduced by the optimization.

However, a compensation attempt is not a guarantee of successful cleanup. The deletion requests can fail, and the implementation catches those errors. Recovering from failed compensation requires additional operational controls.

## Handle ambiguous failures with idempotency and reconciliation

Waiting for a promise to settle addresses the case where an external operation returns a result after another operation fails.

It does not resolve every possible distributed failure.

For example, a payment provider might successfully create a customer, but the application might receive a network timeout instead of the customer ID. From the application's perspective, the promise rejected. From the provider's perspective, the operation succeeded.

Without the customer ID, direct compensation may not be possible.

Two mechanisms can address this class of failure:

**Idempotency.** When supported by the payment provider, a stable idempotency key can associate repeated requests with the same logical operation. Retrying after a timeout should not create another customer simply because the original response was lost.

**Reconciliation.** A recovery process can identify external resources without corresponding local records, investigate incomplete onboarding operations, and retry failed compensations.

Compensating operations should also be safe to retry where the underlying API permits it.

These mechanisms address risks beyond the rollback improvement described here. The implementation and measurements in this case study do not establish that ambiguous provider responses or failed compensations are automatically recovered.

The distinction is important when designing onboarding flows that span a database and an external service.

## Measure the critical path, not the number of concurrent operations

The optimization reduced the successful onboarding path by overlapping independent work. It did not remove any required operation.

| Measurement                  |     Recorded result |
| ---------------------------- | ------------------: |
| Sequential onboarding median |               5.4 s |
| Concurrent onboarding median |               4.4 s |
| Absolute reduction           |               1.0 s |
| Relative reduction           |               18.5% |
| Subscription creation        | Approximately 2.2 s |

The recorded runs ranged from 4.2 to 5.0 seconds, with a 9-second outlier.

These measurements came from real requests to a payment-provider sandbox. They do not establish production latency percentiles, user-perceived performance across different networks, or equivalent results with other payment providers.

Subscription creation remained a significant part of the critical path because it depended on the preceding operations.

Moving it to a background job could shorten the synchronous response further, but that would change the onboarding contract. The application would need to represent a pending subscription, handle subsequent failures, and define when an account becomes ready for use.

I kept the optimization within the existing onboarding saga rather than introducing a new asynchronous contract.

## When to use this approach

This approach is useful when a workflow contains independent asynchronous operations that create resources in separate systems and later converge at a shared dependency.

Before introducing concurrency into such a workflow, determine:

- Which operations can start independently.
- Which subsequent operations require their results.
- Which resources may exist after each possible failure.
- Whether another operation can still succeed after the first failure.
- How to compensate for successful operations and recover from failed compensation.

In LawFlow, overlapping customer creation with local account setup reduced the measured onboarding time by 18.5% while extending the rollback mechanism to cover the newly introduced intermediate states.

The remaining reliability concerns, including ambiguous external responses and failed compensations, require separate recovery mechanisms.

The central engineering consideration is the lifecycle of every operation that can produce a side effect. Starting operations concurrently changes both the successful execution path and the states the application must handle when something fails.
