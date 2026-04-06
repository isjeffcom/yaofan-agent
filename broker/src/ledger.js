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

  getCreditProfileForDid(targetDid) {
    let provided = 0;
    let consumed = 0;
    let disputed = 0;

    for (const event of this.getAll()) {
      if (event.type === "receipt") {
        const amount = Number(event.payload?.settledAmount?.amount ?? 0);
        if (event.payload?.creditor === targetDid) {
          provided += amount;
        }
        if (event.payload?.debtor === targetDid) {
          consumed += amount;
          if (event.payload?.status === "disputed") {
            disputed += amount;
          }
        }
      }

      if (event.type === "dispute" && event.payload?.claimant === targetDid) {
        disputed += 1;
      }
    }

    const netBalance = provided - consumed;
    const outstandingDebt = Math.max(0, consumed - provided);
    const helpfulness = provided;

    // A very small v1 heuristic:
    // helping peers raises score, carrying too much net debt lowers it.
    const score = Math.max(
      0,
      Math.min(1000, 600 + Math.floor(helpfulness / 1000) - Math.floor(outstandingDebt / 1000) - disputed)
    );

    let rating = "neutral";
    if (score >= 750) {
      rating = "strong";
    } else if (score <= 450) {
      rating = "weak";
    }

    return {
      did: targetDid,
      provided,
      consumed,
      netBalance,
      outstandingDebt,
      disputed,
      score,
      rating
    };
  }
}
