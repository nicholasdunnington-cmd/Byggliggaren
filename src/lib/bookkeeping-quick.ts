export type QuickVat = "none" | "25" | "12" | "6" | "reverse";
export type QuickLine = { account_number: string; debit: string; credit: string };
type AccountLine = { account_number: string };

export function quickAccounts(lines: AccountLine[]) {
  const banks = [...new Set(lines.filter((l) => /^19\d{2}$/.test(l.account_number)).map((l) => l.account_number))];
  const costs = [...new Set(lines.filter((l) => /^[5-7]\d{3}$/.test(l.account_number)).map((l) => l.account_number))];
  const bank = banks[0];
  const cost = costs[0];
  if (banks.length !== 1 || costs.length !== 1 || !bank || !cost) return null;
  return { bank, cost };
}

export function parsePaidAmount(value: string): number {
  const cleaned = value.replace(/[\s\u00a0]/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) throw new Error("Ange ett positivt belopp med högst två decimaler");
  const cents = Math.round(Number(cleaned) * 100);
  if (!Number.isSafeInteger(cents) || cents <= 0) throw new Error("Ange ett positivt belopp");
  return cents;
}

/** Uses the existing ledger's reverse-VAT accounts; never assumes VAT from a supplier name. */
export function buildQuickPosting(value: string, template: AccountLine[], vat: QuickVat): QuickLine[] {
  const accounts = quickAccounts(template);
  if (!accounts) throw new Error("Den här mallen behöver fyllas i manuellt");
  const paid = parsePaidAmount(value);
  const row = (account_number: string, debit: number, credit: number): QuickLine => ({
    account_number, debit: debit ? (debit / 100).toFixed(2) : "", credit: credit ? (credit / 100).toFixed(2) : "",
  });
  const rate = vat === "none" || vat === "reverse" ? 0 : Number(vat);
  const tax = Math.round(paid * rate / (100 + rate));
  const result = [row(accounts.bank, 0, paid), row(accounts.cost, paid - tax, 0)];
  if (tax) result.push(row("2641", tax, 0));
  if (vat === "reverse") {
    const reverseTax = Math.round(paid * 0.25);
    const debitAccount = template.some((l) => l.account_number === "2613") ? "2613" : "2614";
    result.push(row(debitAccount, reverseTax, 0), row("2615", 0, reverseTax));
  }
  return result;
}