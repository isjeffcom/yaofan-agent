# Canonical Signing Rules

ACP v0.1 signs the event envelope without the `id` and `signature` fields themselves.

## Canonicalization Steps

1. Start from the full event object.
2. Remove the top-level `id` field.
3. Remove the top-level `signature` field.
4. Recursively sort all object keys in ascending lexical order.
5. Preserve array order exactly as provided.
6. Serialize using UTF-8 JSON with no extra whitespace.
7. Hash the canonical JSON bytes with SHA-256.
8. Sign the canonical JSON bytes with Ed25519.
9. Derive `id` from the SHA-256 digest encoded in lowercase hex.

## Why This Rule Exists

The broker and any third-party implementation need a deterministic byte sequence before signing. Without canonicalization, the same semantic event could hash differently across runtimes.

## Pseudocode

```text
eventToSign = deepClone(event)
delete eventToSign.id
delete eventToSign.signature
canonicalJson = stableStringify(eventToSign)
eventId = sha256(canonicalJson)
signature = ed25519Sign(privateKey, canonicalJson)
```

## Receipt Notes

Receipts are locally signed like any other event. If the counterparty acknowledges the receipt, its detached signature is stored in `payload.counterpartySignature`.
