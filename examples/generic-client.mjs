const brokerUrl = process.env.ACP_BROKER_URL ?? "http://127.0.0.1:7777";

const response = await fetch(`${brokerUrl}/v1/request`, {
  method: "POST",
  headers: {
    "content-type": "application/json"
  },
  body: JSON.stringify({
    requester: "did:key:zGenericExample",
    prompt: "Compare decentralized receipt logs with centralized billing ledgers.",
    budgetTokens: 1000000,
    preferredModels: ["openai:gpt-4.1", "anthropic:claude-3-7-sonnet"],
    deadline: "2026-04-07T12:00:00Z",
    privacyTier: "digest-only",
    notes: "Generic example client."
  })
});

const json = await response.json();
console.log(JSON.stringify(json, null, 2));
