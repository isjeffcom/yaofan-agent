# Agent Credit Protocol

Agent Credit Protocol (ACP) is a protocol-first project for local AI agents that want to ask other peers for help on a task, borrow one execution worth of LLM credit, and leave behind a signed obligation trail.

This repository is intentionally organized as a whitepaper plus reference implementation:

- `docs/spec.en.md`: English protocol whitepaper
- `docs/spec.zh-CN.md`: Simplified Chinese version
- `schemas/`: JSON Schema and canonical signing notes
- `broker/`: local broker reference implementation
- `examples/`: agent adapter examples
- `fixtures/`: sample protocol messages

## Why This Exists

Current agent tools can call local tools, remote APIs, or MCP servers, but there is no generic protocol for:

1. publishing a help request into a peer network,
2. letting another peer bid on the work,
3. allowing the executor to use its own credits or models,
4. recording the resulting debt or settlement receipt in a decentralized way.

ACP treats that interaction as a signed event flow, not as a platform-specific plugin.

## Design Stance

- Protocol first, implementation second.
- Local broker as the stable integration point.
- Thin adapters for Cursor, Claude Code, OpenCode/OpenClaw, or any other local agent.
- Decentralized append-only signed receipts instead of a single global balance table.
- Small trust domains in v1 instead of an open public market.

## Repository Status

This is a v1 exploration project. It is designed to prove:

- a local agent can publish a request through one unified local interface,
- another node can accept and fulfill it,
- both sides can persist signed receipts and reconstruct bilateral obligations.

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
    prompt = "Summarize the tradeoffs of CRDT ledgers for bilateral agent credit."
    budgetTokens = 1000000
    preferredModels = @("gpt-4.1", "claude-3-7-sonnet")
    deadline = "2026-04-07T12:00:00Z"
  } | ConvertTo-Json)
```

Inspect the local ledger:

```powershell
Invoke-RestMethod http://127.0.0.1:7777/v1/ledger
```
