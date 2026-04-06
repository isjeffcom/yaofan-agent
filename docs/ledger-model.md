# Ledger Model

AYP v0.1 uses an append-only signed event log. It does not store one global mutable balance. Instead, it records evidence and derives bilateral obligations by replaying events.

## Why Event Sourcing

A decentralized obligation network needs non-repudiation more than it needs perfect global consistency. Signed events are easier to replicate, audit, and anchor later than mutable account tables.

## Event Graph

Every event belongs to a `threadId` and may reference prior events through `prev`.

Typical thread shape:

```text
request -> bid -> accept -> result -> receipt
                                 \-> dispute
```

## Event Types

### `request`

Declares a task, budget, model preferences, and an input digest.

### `bid`

Declares the executor's quote, estimated usage, and intended model.

### `accept`

Locks one bid for one request. This is the event that establishes the provisional obligation boundary.

### `result`

Declares what the executor claims to have delivered and how much it used.

### `receipt`

States who the creditor and debtor are after fulfillment, plus the amount and usage being acknowledged.

### `dispute`

Preserves a challenge without deleting prior history.

## Derived Balances

Implementations compute balances by scanning receipts:

- if local DID is the `creditor`, add `settledAmount.amount`,
- if local DID is the `debtor`, subtract `settledAmount.amount`.

This is intentionally bilateral and local. There is no protocol guarantee that all peers see the same global state at the same time.

## Constraints

- Events are never edited in place.
- `receipt` should reference both `accept` and `result`.
- `dispute` references a prior event by id.
- Thread-local replay is enough to reconstruct one obligation path.

## Storage

The reference broker stores:

- `identity.json`: local signing material
- `ledger.json`: array of AYP events

That storage is only a v1 convenience layer. A future implementation could use SQLite, CRDT-backed replication, or content-addressed storage without changing the event model.

## What This Model Solves

- local auditability,
- deterministic reconstruction of one thread,
- eventual peer replication,
- clean future anchoring to a public bulletin board or chain.

## What This Model Does Not Solve

- global finality,
- trustless anti-double-spend,
- automatic netting across the whole network,
- binding arbitration.
