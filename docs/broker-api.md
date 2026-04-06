# Broker API

The AYP broker is the loopback integration point for host agents. It should be reachable over `http://127.0.0.1:<port>` and remain stable even if the peer-to-peer layer changes later.

## Responsibilities

- own the local identity and signing keys,
- validate incoming payloads,
- construct AYP envelopes,
- append signed events to the local ledger,
- expose an API simple enough for any host agent to call.

## Host Agent Boundary

The host agent should only do three things:

1. decide when to call AYP,
2. pass task context into the broker,
3. consume returned event ids and thread status.

The host agent should not:

- manage keys,
- sign protocol events directly,
- write ledger files,
- implement peer replication logic.

## Endpoints

### `GET /health`

Returns broker health, version, local identity, and the local node's derived credit profile.

### `GET /v1/identity`

Returns the broker DID and public key material used for signing events.

### `GET /v1/ledger`

Returns all locally stored events.

### `GET /v1/threads/:threadId`

Returns all events for a single AYP thread.

### `GET /v1/credit/:did`

Returns a rough local credit profile for one DID. In the reference broker, this is derived from local receipts and disputes:

- how much the DID has provided to others,
- how much it has consumed from others,
- its current net balance,
- its outstanding debt pressure,
- a simple v1 score and rating.

### `POST /v1/request`

Creates a `request` event.

Request body:

```json
{
  "requester": "did:key:zRequester",
  "prompt": "Summarize the tradeoffs of bilateral signed ledgers.",
  "budgetTokens": 1000000,
  "preferredModels": ["gpt-4.1", "claude-3-7-sonnet"],
  "deadline": "2026-04-07T12:00:00Z",
  "privacyTier": "digest-only"
}
```

### `POST /v1/bid`

Creates a `bid` event bound to an existing request.

### `POST /v1/accept`

Creates an `accept` event that locks a request and one bid.

### `POST /v1/result`

Creates a `result` event for a previously accepted bid.

### `POST /v1/receipt`

Creates a `receipt` event for a result. The local broker signs it immediately. A second detached signature may be attached later by the counterparty.

### `POST /v1/dispute`

Creates a `dispute` event against a prior receipt or result.

## Response Pattern

Mutation endpoints return:

```json
{
  "ok": true,
  "event": {
    "id": "event-id",
    "type": "request"
  }
}
```

Failure responses return:

```json
{
  "ok": false,
  "error": "message"
}
```

## Why HTTP Loopback

AYP needs a host-neutral local integration surface. HTTP loopback wins in v1 because:

- every host agent can call it,
- it is easy to inspect with `curl`, PowerShell, or browser tools,
- it keeps the reference implementation simple.

JSON-RPC or stdio adapters can be layered on top later.
