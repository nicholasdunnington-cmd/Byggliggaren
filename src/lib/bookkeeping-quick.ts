export type QuickVat = "none" | "25" | "12" | "6" | "reverse";
export type QuickLine = { account_number: string; debit: string; credit: string };
type AccountLine = { account_number: string };

export function defaultQuickVat(lines: AccountLine[]): QuickVat {
  if (lines.some((l) => l.account_number === "2615") && lines.some((l) => ["2613", "2614"].includes(l.account_number))) return "reverse";
  return lines.some((l) => l.account_number === "2641") ? "25" : "none";
}

type PostingChoice = { id: string; name: string; lines: (AccountLine & { is_debit: boolean })[] };
type PreviousVoucher = { id: string; description: string; voucher_date: string; voucher_number: number };
type PreviousLine = AccountLine & { voucher_id: string; debit: number; credit: number };

/** Historical vouchers supply read-only suggestions, never edits to the ledger. */
export function recurringPostingChoices(templates: PostingChoice[], vouchers: PreviousVoucher[], lines: PreviousLine[]): PostingChoice[] {
  const choices = templates.map((t) => ({ ...t, lines: t.lines.map((l) => ({ ...l })) }));
  const names = new Set(choices.map((t) => t.name.trim().toLocaleLowerCase("sv-SE")));
  const ordered = [...vouchers].sort((a, b) => b.voucher_date.localeCompare(a.voucher_date) || b.voucher_number - a.voucher_number);
  for (const voucher of ordered) {
    const name = voucher.description.trim();
    const key = name.toLocaleLowerCase("sv-SE");
    if (!name || names.has(key)) continue;
    const activeLines = lines.filter((l) => l.voucher_id === voucher.id && (Number(l.debit) > 0 || Number(l.credit) > 0));
    if (!quickAccounts(activeLines)) continue;
    choices.push({ id: `history:${voucher.id}`, name, lines: activeLines.map((l) => ({ account_number: l.account_number, is_debit: Number(l.debit) > 0 })) });
    names.add(key);
  }
  return choices.sort((a, b) => a.name.localeCompare(b.name, "sv-SE"));
}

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