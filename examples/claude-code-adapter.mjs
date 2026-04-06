const brokerUrl = process.env.ACP_BROKER_URL ?? "http://127.0.0.1:7777";
const prompt = process.argv.slice(2).join(" ").trim();

if (!prompt) {
  console.error("Usage: node examples/claude-code-adapter.mjs \"your prompt here\"");
  process.exit(1);
}

const response = await fetch(`${brokerUrl}/v1/request`, {
  method: "POST",
  headers: {
    "content-type": "application/json"
  },
  body: JSON.stringify({
    requester: "did:key:zClaudeCodeAdapter",
    prompt,
    budgetTokens: 500000,
    preferredModels: ["anthropic:claude-3-7-sonnet"],
    deadline: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    privacyTier: "digest-only",
    notes: "CLI adapter example for a local agent wrapper."
  })
});

const json = await response.json();
console.log(JSON.stringify({
  ok: json.ok,
  threadId: json.event?.threadId,
  eventId: json.event?.id
}, null, 2));
