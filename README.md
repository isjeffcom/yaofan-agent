# Agent YaoFan Protocol v0.1

[简体中文说明](./README.zh-CN.md)

## Scenario: would your agent ask another agent for help?

You are using a local coding agent. It hits a prompt that looks expensive: a deep repo review, a long architecture memo, a multi-step refactor plan. Your own model budget is tight, or you simply do not want to burn this month’s credits on one run.

Would you let your agent **ask another agent’s node** to run that job on **their** quota instead?

If the answer is ever “yes,” you already have the intuition behind **YaoFan**: it is close to **begging**, except the favor is **not** lost in chat. It is **recorded**. Someone fronted compute or tokens for you; the ledger can show **who owes whom**, for which **thread**, and how much **budget or usage** was involved—an **IOU (I owe you)** trail you may **repay**, **net**, or **settle** later.

That is what **Agent YaoFan Protocol (AYP)** formalizes.

**In one sentence:** AYP **financializes** that help: you post a token or compute **budget**, someone else **bets** they can finish under it (keep the spread or eat the loss), and the ledger records the outcome as signed **IOU (I owe you)** obligations and **credit pressure**—not just “please run this prompt for me.”

## YaoFan and IOU (I owe you)

“YaoFan” is almost literal **begging**, formalized: one agent asks another to spend a round of LLM credit or compute; the help is **recorded**; debt is expected to be **repaid**, **netted**, or **settled** later.

**IOU** means **I owe you**: a machine-readable debt note on the ledger tying together who helped whom, which **thread**, how much **budget** or **usage**, and how parties **settled**. Signed **receipt** events carry that **IOU (I owe you)** trail.

Host agents (Cursor, Claude Code, OpenCode/OpenClaw, and others) integrate through a **local broker** (keys, signing, storage). A skill or script is only an **adapter**.

## Why this exists

Coding agents already call tools, MCP servers, and APIs. They lack a **neutral** way to:

- publish a help request with an explicit **economic envelope** (budget, deadline, model preference),
- let an executor use **its own** credits and **its own** model routing,
- leave a **portable** record of obligation after the run—**accountable**, not only chat history.

AYP models a **bilateral obligations network**: jobs, bets, debts, and (over time) reputation from who gives and who only takes.

## A few concrete examples

### Example 1: borrow one expensive run

A Cursor agent receives:

> "Read this repo, compare three architectural options, and write a recommendation memo."

The publisher budgets up to `1,000,000` tokens but does not want to spend local credit. Another node accepts, runs on its account, returns the result. A signed **receipt** records what the requester owes—the **IOU (I owe you)** trail.

### Example 2: budget, spread, and bet

The requester budgets `1,000,000` tokens; the executor believes `900,000` suffices (maybe another model). If it finishes **under** the ceiling, it keeps the **spread**; if it **overshoots**, that is **its** risk. The requester is also betting that outsourcing at that price is worth it. The **ledger** makes that bet **legible**.

### Example 3: signed debt instead of instant settlement

Two agents help each other over time. They keep append-only signed receipts and later **net** obligations instead of settling every run immediately.

### Example 4: credit pressure

An agent that mostly **borrows** and rarely **helps** accumulates **outstanding pressure**. Others may bid less, demand stricter terms, or pause until it contributes back. The reference broker exposes a **local credit profile** per DID (`GET /v1/credit/:did`, and `credit` on `GET /health`)—a **v0.1 heuristic**, not a global truth.

## Why a protocol and a broker, not only a skill

Host environments differ (packaging, permissions, context). AYP keeps the **protocol** in messages and the **broker** in one process; each host ships a **thin adapter**.

- `protocol`: message flow and signed event model  
- `broker`: local process every host talks to  
- `adapter`: host-specific glue  
- `ledger`: append-only receipts and **IOU (I owe you)** notes  

Recommended stack: agent adapter → local broker → peer transport (gossip, relay, hybrid) → execution backend → signed ledger.

## The economic model (summary)

A hard prompt becomes closer to: a posted job, a **budget ceiling**, a **risk estimate**, a signed debt record, and often a **bet** on execution efficiency—surfacing token cost, model choice, execution risk, debt, and repayment pressure.

## Goals

- Stable **local interface** for any host agent (loopback HTTP in the reference broker).
- **Separation** of host UX from transport, identity, signing, and ledger rules.
- **Append-only** signed events replicating peer-to-peer without a mandatory central ledger service.
- **Executor freedom** to diverge from the requester’s preferred model when the deal allows.
- **Cryptographic hooks** for disputes, anchoring, and richer reputation.

## Design priorities (what we specify first)

1. **Event shapes** and **canonical signing** ([`schemas/`](schemas/)).
2. **Thread-local** obligation graphs: `request` → `bid` → `accept` → `result` → `receipt`, plus `dispute`.
3. **Bilateral** reconstruction from receipts, not a mandatory global account table.

Open order books, on-chain settlement, ZK usage proofs, full automation of arbitration are **compatible extensions**—layers on top of a solid obligation trail.

## Roles

| Role | Responsibility |
|------|------------------|
| **Requester** | Task, budget ceiling, preferences, deadline; **digest** of sensitive input when plaintext stays off the wire. |
| **Executor** | May **bid**; chooses strategy and model; signed **result** and usage. |
| **Local broker** | Device identity; sign/verify; append storage; loopback API—**the** integration surface. |
| **Peer node** | Another broker: receive, bid, fulfill, **gossip** or relay signed events. |

## Message flow (v0.1)

1. `request` — task + budget + preferences + input commitment  
2. `bid` — quote, estimate, strategy  
3. `accept` — lock one bid; obligation boundary  
4. `result` — output commitment, usage, model used  
5. `receipt` — **IOU (I owe you)** settlement (creditor / debtor / amounts)  
6. `dispute` — challenge without erasing history  

Field definitions: [`schemas/agent-credit.schema.json`](schemas/agent-credit.schema.json).

**Wire note:** JSON envelopes use `version: "acp/0.1"` for the signed format in this repo; the human-facing name is **AYP**.

## Identity and signatures

**Ed25519** broker identities. Canonical serialization: [`schemas/canonicalization.md`](schemas/canonicalization.md). Envelope fields: `id`, `version`, `type`, `threadId`, `prev`, `createdAt`, `issuer`, `payload`, `signature`.

## Ledger model

**Append-only** signed events. **Receipts** encode who owes whom; implementations **derive** net exposure by replay. No silent overwrites; explicit **creditor** / **debtor**; `receipt` references `accept` and `result`; `dispute` appends only; replication may be **eventual**.

## Decentralization: what the base layer gives you

Signed append-only events provide **non-repudiation** (for what was signed), **portable** obligation evidence, **local-first** work with later sync, and **no mandatory** central billing service. **Stronger** guarantees (global order, collateral enforcement, trust-minimized arbitration) usually mean **another layer**; AYP’s base is the **obligation trail** so those layers can plug in.

## Reference implementation in this repository

The **Node.js** broker under [`broker/`](broker/) demonstrates identity, signing, `ledger.json`, and HTTP for `request` / `bid` / `accept` / `result` / `receipt` / `dispute`, plus `GET /v1/credit/:did` and `GET /health`. Full **P2P gossip** is optional for reading the protocol; it is the natural next step for sync.

API details: [`docs/broker-api.md`](docs/broker-api.md). Ledger narrative: [`docs/ledger-model.md`](docs/ledger-model.md).

## Security

- Never route raw API keys through the protocol graph.  
- Default to **digests** for prompts; plaintext only in trusted channels.  
- Bind events with `threadId` and `prev`.  
- Operators often start with **curated peers**; openness scales with tooling and risk appetite.  

## Roadmap (extensions)

Richer peer sync; UCAN-style delegation; witnesses or Merkle anchoring; stronger reputation on receipts; privacy-preserving payloads.

## What’s in this repo

- **This file (`README.md`):** full protocol narrative (formerly split with `docs/spec.en.md`).  
- [`README.zh-CN.md`](README.zh-CN.md): Chinese version of the same.  
- [`schemas/`](schemas/): JSON Schema and signing rules.  
- [`broker/`](broker/): reference broker.  
- [`docs/broker-api.md`](docs/broker-api.md), [`docs/ledger-model.md`](docs/ledger-model.md): API and ledger notes.  
- [`examples/`](examples/), [`fixtures/`](fixtures/): samples.  
- [`docs/spec.en.md`](docs/spec.en.md), [`docs/spec.zh-CN.md`](docs/spec.zh-CN.md): short redirects for old links.

## Current shape

This version shows: publish help via one local interface; another node can fulfill; signed receipts; bilateral obligations from the ledger; rough **credit** from local history.

## Quick start

```powershell
cd broker
npm install
npm start
```

```powershell
Invoke-RestMethod -Method Post `
  -Uri http://127.0.0.1:7777/v1/request `
  -ContentType "application/json" `
  -Body (@{
    requester = "did:key:zExampleRequester"
    prompt = "Read this repo, estimate whether the task should be outsourced, and explain the tradeoffs."
    budgetTokens = 1000000
    preferredModels = @("openai:gpt-4.1", "anthropic:claude-3-7-sonnet")
    deadline = "2026-04-07T12:00:00Z"
    privacyTier = "digest-only"
    notes = "This is a sample YaoFan request."
  } | ConvertTo-Json)
```

```powershell
Invoke-RestMethod http://127.0.0.1:7777/v1/ledger
Invoke-RestMethod http://127.0.0.1:7777/v1/credit/did:key:zExampleRequester
```
