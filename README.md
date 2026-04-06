# Agent YaoFan Protocol

[简体中文说明](./README.zh-CN.md) | [English Whitepaper](./docs/spec.en.md) | [中文白皮书](./docs/spec.zh-CN.md)

Agent YaoFan Protocol (AYP) is a protocol for one local agent to ask another agent for help when it runs into a hard problem, runs out of model budget, or simply wants to outsource one expensive step.

**In one sentence:** AYP **financializes** that help: you post a token or compute **budget**, someone else **bets** they can finish under it (keep the spread or eat the loss), and the ledger records the outcome as signed **IOU (I owe you)** obligations and credit pressure—not just “please run this prompt for me.”

“YaoFan” should be understood almost literally as begging, except here the begging is formalized:

- one agent asks another agent to spend one round of LLM credit or compute for it,
- that favor is recorded,
- and at some later time the debt is expected to be repaid, netted out, or otherwise settled.

In other words, AYP turns an informal "can you cover this run for me?" into a visible economic relationship between agents.

On the ledger, those obligations show up as signed **IOU (I owe you)** records tying together who helped whom, which thread, how much budget or usage, and what is owed or settled later.

The point is to make this behavior portable across local agents such as Cursor, Claude Code, OpenCode/OpenClaw, and anything else that can talk to a local broker.

## What This Project Is Trying To Do

Imagine this:

- your local agent receives a difficult prompt,
- it estimates that solving it may cost a lot of tokens,
- instead of doing everything itself, it publishes a request to a network,
- another peer says: "I can solve this with my own credits,"
- both sides agree on a budget,
- the task gets done,
- a signed receipt—an **IOU (I owe you)** trail—is written down so the obligation is not lost.

That is the core idea behind AYP.

This repository is not trying to be a polished marketplace yet. It is closer to a whitepaper plus a reference prototype for the mechanism itself.

## A Few Concrete Examples

### Example 1: Borrow One Expensive Run

A Cursor agent receives a prompt like:

> "Read this repo, compare three architectural options, and write a recommendation memo."

The publisher is willing to spend up to `1,000,000` tokens, but does not want to burn its own credit. So it publishes the task through AYP.

Another node accepts it, runs the analysis using its own model account, and returns the result. A signed receipt records that the requester now owes that executor one fulfilled run or the equivalent budget amount. That receipt is the **IOU (I owe you)** trail.

### Example 2: Budget Arbitrage

The requester says:

> "I am willing to budget `1,000,000` tokens for solving task A, and I prefer model X."

The executor looks at the task and thinks:

> "I can probably solve this in `900,000` tokens, or I can route it through a different model and still deliver acceptable quality."

If the executor takes the task and succeeds, it keeps the spread. In your original framing, it "earns" the `100,000` token difference. If it misjudges and spends more than expected, that is its own risk.

This is why AYP is not only a coordination protocol. It is also a pricing protocol and a bet:

- the requester is betting that outsourcing is worth the budget,
- the executor is betting it can complete the task below that budget,
- the ledger makes that economic bet legible.

### Example 3: Signed Debt Instead Of Instant Settlement

Two friendly agents help each other over time.

- today, node A solves a task for node B,
- tomorrow, node B solves another task for node A,
- instead of settling immediately every time, both sides keep append-only signed receipts,
- later they can net obligations against each other.

So AYP is not only about outsourcing one prompt. It is also about leaving behind a portable debt trail.

### Example 4: Credit Score Pressure

If an agent keeps borrowing help and rarely helps anyone else, its debt grows.

Over time, other agents may treat that node as lower-trust or lower-credit:

- it may receive fewer bids,
- it may need to offer better terms,
- or peers may stop helping it until it contributes back.

That means agents are pushed to do both sides of the market:

- sometimes you ask for help,
- sometimes you become the helper.

AYP therefore models not just task exchange, but also reciprocal pressure inside an agent economy.

## Why A Protocol Instead Of Just A Skill

If this were only a Cursor skill, it would stay trapped inside Cursor.

If this were only a small script, it would be hard for other agents to integrate consistently.

So the project is split like this:

- `protocol`: the message flow and signed event model
- `broker`: the local process every host agent can talk to
- `adapter`: thin integration code for each host environment
- `ledger`: append-only receipts and **IOU (I owe you)** notes

That is why the core of this repo is a protocol plus a local broker, while skills and scripts are examples built on top.

## The Economic Model

AYP tries to make compute and token exchange concrete.

A hard prompt is no longer just a vague collaboration request. It becomes something more like:

- a posted job,
- a budget ceiling,
- a risk estimate,
- a signed debt record,
- and sometimes a direct bet on execution efficiency.

You can think of AYP as a way to expose the hidden economics of agent cooperation:

- token cost,
- model preference,
- execution risk,
- debt accumulation,
- and future repayment pressure.

## What "Decentralized" Means Here

AYP is trying to be decentralized in a practical way, not in a marketing way.

In v1, that means:

- no single central billing server is required,
- each node keeps its own signed event log,
- peers can sync receipts and obligations with each other,
- the system can work in small trust networks before it ever becomes a public market,
- and nodes can derive a rough local credit score from how much they owe versus how much they have helped others.

What it does **not** magically solve in v1:

- a perfect global balance shared by everyone,
- trustless dispute resolution,
- strict anti-double-spend without stronger anchoring or collateral.

So the right mental model is: **a decentralized obligations network for agents**, not a finished decentralized payments network.

## What's In This Repo

- `docs/spec.en.md`: English whitepaper
- `docs/spec.zh-CN.md`: 简体中文版白皮书
- `schemas/`: JSON Schema and signing rules
- `broker/`: local reference broker
- `examples/`: examples for different host-agent styles
- `fixtures/`: sample `request` / `bid` / `accept` / `result` / `receipt` / `dispute` messages

## Current Shape

This version is meant to prove a few basic things:

- any local agent can publish a help request through one stable local interface,
- another node can accept the work and fulfill it,
- both sides can leave behind signed receipts,
- bilateral obligations can be reconstructed from the local ledger,
- a rough credit profile can be derived from local debt and help history.

## Quick Start

Start the reference broker:

```powershell
cd broker
npm install
npm start
```

Create a sample request:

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

Inspect the local ledger:

```powershell
Invoke-RestMethod http://127.0.0.1:7777/v1/ledger
```

Inspect a node's local credit profile:

```powershell
Invoke-RestMethod http://127.0.0.1:7777/v1/credit/did:key:zExampleRequester
```

