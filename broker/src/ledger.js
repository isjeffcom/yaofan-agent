import fs from "node:fs";
import path from "node:path";

export class LedgerStore {
  constructor(dataDir) {
    this.dataDir = dataDir;
    this.ledgerPath = path.join(dataDir, "ledger.json");
    fs.mkdirSync(dataDir, { recursive: true });
    if (!fs.existsSync(this.ledgerPath)) {
      fs.writeFileSync(this.ledgerPath, "[]\n", "utf8");
    }
  }

  getAll() {
    return JSON.parse(fs.readFileSync(this.ledgerPath, "utf8"));
  }

  append(event) {
    const current = this.getAll();
    current.push(event);
    fs.writeFileSync(this.ledgerPath, `${JSON.stringify(current, null, 2)}\n`, "utf8");
    return event;
  }

  getThread(threadId) {
    return this.getAll().filter((event) => event.threadId === threadId);
  }

  getById(eventId) {
    return this.getAll().find((event) => event.id === eventId);
  }

  getBalanceForDid(localDid) {
    let balance = 0;
    for (const event of this.getAll()) {
      if (event.type !== "receipt") {
        continue;
      }

      const amount = Number(event.payload?.settledAmount?.amount ?? 0);
      if (event.payload?.creditor === localDid) {
        balance += amount;
      }
      if (event.payload?.debtor === localDid) {
        balance -= amount;
      }
    }
    return balance;
  }
}
