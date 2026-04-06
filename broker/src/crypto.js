import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function makeDidFromPublicKey(publicKeyDer) {
  return `did:key:z${publicKeyDer.toString("base64url")}`;
}

export function sha256Hex(input) {
  return crypto.createHash("sha256").update(input).digest("hex");
}

export function signString(privateKeyPem, content) {
  return crypto.sign(null, Buffer.from(content), privateKeyPem).toString("base64");
}

export function loadOrCreateIdentity(dataDir) {
  ensureDir(dataDir);
  const identityPath = path.join(dataDir, "identity.json");

  if (fs.existsSync(identityPath)) {
    return JSON.parse(fs.readFileSync(identityPath, "utf8"));
  }

  const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
  const privateKeyPem = privateKey.export({ type: "pkcs8", format: "pem" });
  const publicKeyPem = publicKey.export({ type: "spki", format: "pem" });
  const publicKeyDer = publicKey.export({ type: "spki", format: "der" });

  const identity = {
    did: makeDidFromPublicKey(publicKeyDer),
    publicKey: publicKeyPem.toString(),
    privateKey: privateKeyPem.toString()
  };

  fs.writeFileSync(identityPath, `${JSON.stringify(identity, null, 2)}\n`, "utf8");
  return identity;
}
