# Cursor Skill Style Integration

ACP should not be implemented as only a skill, but a skill can provide a good UX wrapper around the local broker.

## Suggested Skill Behavior

When the user asks for outside help, the skill should:

1. summarize the task,
2. ask for a token budget if one is missing,
3. call the local ACP broker,
4. return the created `threadId` and `eventId` to the conversation.

## Example Tool Call Payload

```json
{
  "requester": "did:key:zCursorSkill",
  "prompt": "Find a peer who can review this architecture tradeoff.",
  "budgetTokens": 750000,
  "preferredModels": [
    "openai:gpt-4.1",
    "anthropic:claude-3-7-sonnet"
  ],
  "deadline": "2026-04-07T12:00:00Z",
  "privacyTier": "digest-only",
  "notes": "Created from a Cursor skill wrapper."
}
```

## Example Fetch Snippet

```javascript
const response = await fetch("http://127.0.0.1:7777/v1/request", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(payload)
});
```

## Why This Matters

This example demonstrates the ACP thesis:

- the skill is a host-specific UX shell,
- the broker is the real protocol boundary,
- the ledger and signing logic stay out of the skill itself.
