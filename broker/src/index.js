import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { canonicalizeEvent } from "./canonical-json.js";
import { LedgerStore } from "./ledger.js";
import { loadOrCreateIdentity, sha256Hex, signString } from "./crypto.js";
import {
  validateAccept,
  validateBid,
  validateDispute,
  validateReceipt,
  validateRequest,
  validateResult
} from "./validators.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.resolve(__dirname, "../data");
const identity = loadOrCreateIdentity(dataDir);
const ledger = new LedgerStore(dataDir);
const port = Number(process.env.ACP_PORT ?? 7777);

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, { "content-type": "application/json; charset=utf-8" });
  response.end(`${JSON.stringify(payload, null, 2)}\n`);
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let raw = "";
    request.on("data", (chunk) => {
      raw += chunk;
    });
    request.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (error) {
        reject(new Error("Request body must be valid JSON"));
      }
    });
    request.on("error", reject);
  });
}

function eventEnvelope(type, threadId, prev, payload) {
  const event = {
    version: "acp/0.1",
    type,
    threadId,
    prev,
    createdAt: new Date().toISOString(),
    issuer: {
      did: identity.did,
      publicKey: identity.publicKey
    },
    payload
  };

  const canonical = canonicalizeEvent(event);
  const id = sha256Hex(canonical);

  return {
    ...event,
    id,
    signature: {
      algorithm: "Ed25519",
      value: signString(identity.privateKey, canonical)
    }
  };
}

function modelRefFromString(value) {
  const [provider = "custom", ...rest] = String(value).split(":");
  return {
    provider,
    name: rest.length > 0 ? rest.join(":") : provider
  };
}

function digestFromString(value) {
  return `sha256:${sha256Hex(value)}`;
}

function buildRequest(body) {
  validateRequest(body);
  const threadId = body.threadId ?? cryptoRandomId();
  return eventEnvelope("request", threadId, [], {
    requester: body.requester,
    taskSummary: body.prompt.slice(0, 280),
    inputDigest: digestFromString(body.prompt),
    budget: {
      maxInputTokens: body.maxInputTokens ?? body.budgetTokens,
      maxOutputTokens: body.maxOutputTokens ?? body.budgetTokens,
      budgetTokens: body.budgetTokens
    },
    preferredModels: body.preferredModels.map(modelRefFromString),
    deadline: body.deadline,
    privacyTier: body.privacyTier ?? "digest-only",
    notes: body.notes ?? ""
  });
}

function buildBid(body) {
  validateBid(body);
  return eventEnvelope("bid", body.threadId, [body.requestId], {
    requestId: body.requestId,
    executor: body.executor,
    quotedCost: {
      currency: "TOKENS",
      amount: body.quotedCost
    },
    estimatedUsage: {
      inputTokens: body.estimatedInputTokens ?? 0,
      outputTokens: body.estimatedOutputTokens ?? 0,
      totalTokens: body.estimatedTotalTokens ?? 0
    },
    estimatedLatencyMs: body.estimatedLatencyMs ?? 0,
    executionModel: modelRefFromString(body.model),
    strategy: body.strategy ?? "Use local execution strategy."
  });
}

function buildAccept(body) {
  validateAccept(body);
  return eventEnvelope("accept", body.threadId, [body.requestId, body.bidId], {
    requestId: body.requestId,
    bidId: body.bidId,
    requester: body.requester,
    executor: body.executor,
    acceptedCost: {
      currency: "TOKENS",
      amount: body.acceptedCost ?? 0
    },
    acceptedBudgetTokens: body.acceptedBudgetTokens ?? body.acceptedCost ?? 0,
    settlementMode: body.settlementMode ?? "iou"
  });
}

function buildResult(body) {
  validateResult(body);
  const totalTokens = Number(body.inputTokens ?? 0) + Number(body.outputTokens ?? 0);
  return eventEnvelope("result", body.threadId, [body.acceptId], {
    acceptId: body.acceptId,
    executor: body.executor,
    outputDigest: digestFromString(body.output),
    usedModel: modelRefFromString(body.model),
    actualUsage: {
      inputTokens: Number(body.inputTokens ?? 0),
      outputTokens: Number(body.outputTokens ?? 0),
      totalTokens
    },
    completionSummary: body.output.slice(0, 280),
    artifacts: Array.isArray(body.artifacts) ? body.artifacts : []
  });
}

function buildReceipt(body) {
  validateReceipt(body);
  return eventEnvelope("receipt", body.threadId, [body.acceptId, body.resultId], {
    acceptId: body.acceptId,
    resultId: body.resultId,
    creditor: body.creditor,
    debtor: body.debtor,
    settledAmount: {
      currency: "TOKENS",
      amount: body.amount
    },
    settledUsage: {
      inputTokens: Number(body.inputTokens ?? 0),
      outputTokens: Number(body.outputTokens ?? 0),
      totalTokens: Number(body.inputTokens ?? 0) + Number(body.outputTokens ?? 0)
    },
    status: body.status ?? "pending-counterparty",
    ...(body.counterpartySignature
      ? {
          counterpartySignature: {
            signer: body.counterpartySigner ?? "unknown",
            algorithm: "Ed25519",
            value: body.counterpartySignature
          }
        }
      : {})
  });
}

function buildDispute(body) {
  validateDispute(body);
  return eventEnvelope("dispute", body.threadId, [body.againstEventId], {
    againstEventId: body.againstEventId,
    claimant: body.claimant,
    reason: body.reason,
    summary: body.summary,
    evidence: Array.isArray(body.evidence) ? body.evidence : []
  });
}

function cryptoRandomId() {
  return `thread-${Math.random().toString(36).slice(2, 10)}`;
}

function persistBuiltEvent(builder, body) {
  const event = builder(body);
  ledger.append(event);
  return event;
}

const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://${request.headers.host}`);

    if (request.method === "GET" && url.pathname === "/health") {
      const credit = ledger.getCreditProfileForDid(identity.did);
      return sendJson(response, 200, {
        ok: true,
        version: "acp/0.1",
        did: identity.did,
        balance: ledger.getBalanceForDid(identity.did),
        credit
      });
    }

    if (request.method === "GET" && url.pathname === "/v1/identity") {
      return sendJson(response, 200, {
        ok: true,
        identity: {
          did: identity.did,
          publicKey: identity.publicKey
        }
      });
    }

    if (request.method === "GET" && url.pathname === "/v1/ledger") {
      return sendJson(response, 200, {
        ok: true,
        events: ledger.getAll()
      });
    }

    if (request.method === "GET" && url.pathname.startsWith("/v1/credit/")) {
      const did = decodeURIComponent(url.pathname.replace("/v1/credit/", ""));
      return sendJson(response, 200, {
        ok: true,
        credit: ledger.getCreditProfileForDid(did)
      });
    }

    if (request.method === "GET" && url.pathname.startsWith("/v1/threads/")) {
      const threadId = decodeURIComponent(url.pathname.replace("/v1/threads/", ""));
      return sendJson(response, 200, {
        ok: true,
        threadId,
        events: ledger.getThread(threadId)
      });
    }

    if (request.method === "POST" && url.pathname === "/v1/request") {
      const body = await readJsonBody(request);
      const event = persistBuiltEvent(buildRequest, body);
      return sendJson(response, 201, { ok: true, event });
    }

    if (request.method === "POST" && url.pathname === "/v1/bid") {
      const body = await readJsonBody(request);
      const event = persistBuiltEvent(buildBid, body);
      return sendJson(response, 201, { ok: true, event });
    }

    if (request.method === "POST" && url.pathname === "/v1/accept") {
      const body = await readJsonBody(request);
      const event = persistBuiltEvent(buildAccept, body);
      return sendJson(response, 201, { ok: true, event });
    }

    if (request.method === "POST" && url.pathname === "/v1/result") {
      const body = await readJsonBody(request);
      const event = persistBuiltEvent(buildResult, body);
      return sendJson(response, 201, { ok: true, event });
    }

    if (request.method === "POST" && url.pathname === "/v1/receipt") {
      const body = await readJsonBody(request);
      const event = persistBuiltEvent(buildReceipt, body);
      return sendJson(response, 201, { ok: true, event });
    }

    if (request.method === "POST" && url.pathname === "/v1/dispute") {
      const body = await readJsonBody(request);
      const event = persistBuiltEvent(buildDispute, body);
      return sendJson(response, 201, { ok: true, event });
    }

    sendJson(response, 404, { ok: false, error: "Route not found" });
  } catch (error) {
    sendJson(response, 400, {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`ACP broker listening on http://127.0.0.1:${port}`);
  console.log(`Local DID: ${identity.did}`);
});
