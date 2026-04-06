# Agent Credit Protocol v0.1

## Abstract

Agent Credit Protocol (ACP) defines a protocol for local AI agents to request help from remote peers, negotiate a budget, delegate one execution worth of model usage, and record the resulting obligation with signed receipts. ACP is protocol-first and local-first: each agent integrates through a local broker instead of embedding network, identity, and ledger logic directly into a platform-specific skill.

## Problem

Modern coding agents can invoke tools, local scripts, MCP servers, and cloud APIs, but they lack a neutral protocol for asking another peer to solve a task on its behalf. ACP addresses the case where:

- the requester has a task but does not want or cannot spend local model credits,
- the executor is willing to spend its own credits or route through a different model,
- both sides want a durable, decentralized record of who owes what after the task is done.

ACP treats this as a bilateral obligation network rather than as a centralized billing platform.

## Goals

- Provide a common local interface for any host agent.
- Separate agent UX from transport, identity, and ledger rules.
- Support decentralized append-only receipt replication.
- Allow executors to choose different models than the requester preferred.
- Preserve enough cryptographic evidence to support disputes and later anchoring.

## Non-Goals

- A global strongly consistent balance table.
- A trustless open public marketplace in v1.
- On-chain payment rails or token economics.
- Privacy-preserving zero-knowledge settlement.
- Guaranteed enforcement without a trust domain, collateral, or arbitration.

## Roles

### Requester

Publishes a task request with a budget ceiling, preferred models, time constraints, and a commitment to the original input.

### Executor

Evaluates the request, returns a bid, chooses its own execution strategy, and produces a signed fulfillment result.

### Local Broker

The stable integration surface for host agents. The broker owns keys, signs events, stores the local ledger, validates schema, and exposes a loopback API.

### Peer Node

A remote broker that can receive a request, place a bid, accept work, or replicate ledger events.

## Why A Broker Instead Of Only A Skill

A single skill is not enough because each host agent exposes different plugin surfaces, permission models, and packaging formats. The protocol must remain independent from those environments. ACP therefore treats a skill as an adapter, not the protocol itself.

The recommended decomposition is:

1. Thin agent adapter
2. Local broker
3. Peer transport layer
4. Execution engine
5. Signed event ledger

## Message Flow

ACP v0.1 defines the following minimum event flow:

1. `request`
2. `bid`
3. `accept`
4. `result`
5. `receipt`
6. `dispute`

### Request

The requester publishes a task summary, budget limit, preferred models, deadline, and a digest of the original prompt or work package.

### Bid

The executor proposes an estimated cost, expected latency, execution strategy, and model family.

### Accept

The requester locks one bid for the thread and establishes the obligation boundary.

### Result

The executor returns a result summary, output commitment, usage declaration, and model actually used.

### Receipt

Both sides sign the final settlement evidence for the execution.

### Dispute

Either side can challenge the result based on overcharge, model mismatch, replay, or non-delivery.

## Identity And Signatures

ACP v0.1 uses Ed25519 identities. A broker owns one long-lived device identity and may derive per-session keys later. Each event is canonically serialized, hashed, and signed.

Required envelope fields:

- `id`
- `version`
- `type`
- `threadId`
- `prev`
- `createdAt`
- `issuer`
- `payload`
- `signature`

## Ledger Model

ACP does not maintain a global mutable balance table. Instead, it stores append-only signed events. Bilateral balances are derived by replaying events for a given counterparty or thread.

Key principles:

- no destructive rewrites,
- explicit debt direction,
- receipts reference the accepted bid and result they settle,
- disputes are events, not state mutations,
- replication can be eventual and partial.

## Decentralization Boundary

ACP can realistically provide:

- peer-to-peer replication,
- local-first brokers,
- bilateral non-repudiation through signatures,
- offline event creation followed by later synchronization.

ACP cannot provide, without much higher cost:

- a trustless global final balance,
- strong anti-double-spend guarantees without anchoring or collateral,
- forced dispute resolution without arbitration.

That boundary is intentional. v0.1 targets an auditable obligation network, not a fully trustless payment network.

## Recommended Storage Strategy

- Local ledger: JSON event log or embedded database
- Peer sync: gossip or scoped relay replication
- Optional future anchoring: Merkle batch root to a public chain or bulletin board

## Reference Implementation Scope

The repository includes a minimal Node.js broker that:

- generates or loads an Ed25519 identity,
- validates and signs events,
- stores the local ledger on disk,
- exposes loopback endpoints for `request`, `bid`, `accept`, `result`, `receipt`, and `dispute`.

The reference broker does not implement a full P2P network. It exists to prove the protocol surface and the ledger model.

## Security Considerations

- Never broadcast raw API keys.
- Treat prompt bodies as sensitive; share digests by default and full payloads only in trusted channels.
- Bind every event to a thread and previous event references to reduce replay ambiguity.
- Keep v1 deployments allowlist-based.

## Future Work

- richer gossip synchronization,
- UCAN-style delegated capabilities,
- optional third-party witnesses,
- anchoring batches of receipts to a public ledger,
- local reputation and risk scoring,
- privacy-preserving payload exchange.
