function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function assertString(value, fieldName) {
  assert(typeof value === "string" && value.trim().length > 0, `${fieldName} must be a non-empty string`);
}

function assertArray(value, fieldName) {
  assert(Array.isArray(value), `${fieldName} must be an array`);
}

export function validateRequest(body) {
  assertString(body.requester, "requester");
  assertString(body.prompt, "prompt");
  assert(typeof body.budgetTokens === "number" && body.budgetTokens > 0, "budgetTokens must be a positive number");
  assertArray(body.preferredModels, "preferredModels");
  assertString(body.deadline, "deadline");
}

export function validateBid(body) {
  assertString(body.threadId, "threadId");
  assertString(body.requestId, "requestId");
  assertString(body.executor, "executor");
  assert(typeof body.quotedCost === "number" && body.quotedCost >= 0, "quotedCost must be a non-negative number");
  assertString(body.model, "model");
}

export function validateAccept(body) {
  assertString(body.threadId, "threadId");
  assertString(body.requestId, "requestId");
  assertString(body.bidId, "bidId");
  assertString(body.requester, "requester");
  assertString(body.executor, "executor");
}

export function validateResult(body) {
  assertString(body.threadId, "threadId");
  assertString(body.acceptId, "acceptId");
  assertString(body.executor, "executor");
  assertString(body.output, "output");
  assertString(body.model, "model");
}

export function validateReceipt(body) {
  assertString(body.threadId, "threadId");
  assertString(body.acceptId, "acceptId");
  assertString(body.resultId, "resultId");
  assertString(body.creditor, "creditor");
  assertString(body.debtor, "debtor");
  assert(typeof body.amount === "number" && body.amount >= 0, "amount must be a non-negative number");
}

export function validateDispute(body) {
  assertString(body.threadId, "threadId");
  assertString(body.againstEventId, "againstEventId");
  assertString(body.claimant, "claimant");
  assertString(body.reason, "reason");
  assertString(body.summary, "summary");
}
