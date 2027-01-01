/**
 * Resultat- och balansräkning per konto ur huvudboken, för fliken Resultat & balans.
 * Resultatkonton räknas inom valt år; balanskonton räknas ackumulerat till årets slut
 * så att föregående års utgående balanser blir ingående balanser utan IB-verifikat.
 */

export type StatementAccount = { account_number: string; name: string; account_type: string };
export type StatementVoucher = { id: string; voucher_date: string };
export type StatementLine = { voucher_id: string; account_number: string; debit: number | string | null; credit: number | string | null };
export type StatementRow = { account_number: string; name: string; amount: number };

/** 899x för om årets resultat till 2099 och är ingen kostnad i resultaträkningen. */
const isResultClosing = (nr: string) => /^899\d$/.test(nr);
const significant = (n: number) => Math.abs(n) >= 0.005;

export function yearStatement(lines: StatementLine[], vouchers: StatementVoucher[], accounts: StatementAccount[], year: string) {
  const voucherYear = new Map(vouchers.map((v) => [v.id, v.voucher_date.slice(0, 4)]));
  const accByNr = new Map(accounts.map((a) => [a.account_number, a]));
  const typeOf = (nr: string) => accByNr.get(nr)?.account_type ?? "";
  const isPnl = (nr: string) => ["revenue", "expense"].includes(typeOf(nr));

  const inYear = new Map<string, number>(); // resultatkonton, debet − kredit under året
  const cumulative = new Map<string, number>(); // balanskonton, debet − kredit till årets slut
  let pnlYear = 0; // alla resultatkonton inkl. 899x under året
  let pnlEarlier = 0; // alla resultatkonton inkl. 899x före året
  for (const l of lines) {
    const y = voucherYear.get(l.voucher_id);
    if (!y || y > year) continue;
    const value = Number(l.debit || 0) - Number(l.credit || 0);
    const nr = l.account_number;
    if (isPnl(nr)) {
      if (y === year) {
        pnlYear += value;
        if (!isResultClosing(nr)) inYear.set(nr, (inYear.get(nr) ?? 0) + value);
      } else pnlEarlier += value;
    } else cumulative.set(nr, (cumulative.get(nr) ?? 0) + value);
  }

  const group = (sums: Map<string, number>, types: string[], signFlip: boolean): StatementRow[] =>
    Array.from(sums.entries())
      .filter(([nr]) => types.includes(typeOf(nr)))
      .map(([nr, saldo]) => ({ account_number: nr, name: accByNr.get(nr)?.name ?? "", amount: signFlip ? -saldo : saldo }))
      .filter((r) => significant(r.amount))
      .sort((a, b) => a.account_number.localeCompare(b.account_number));
  const sum = (rows: StatementRow[]) => rows.reduce((s, r) => s + r.amount, 0);

  const revenue = group(inYear, ["revenue"], true);
  const expense = group(inYear, ["expense"], false);
  const assets = group(cumulative, ["asset"], false);
  const liabilities = group(cumulative, ["liability"], true);
  const equity = group(cumulative, ["equity"], true);

  const revenueTotal = sum(revenue);
  const expenseTotal = sum(expense);
  const assetsTotal = sum(assets);
  const liabilitiesTotal = sum(liabilities);
  const equityTotal = sum(equity);
  /** Årets resultat som ännu inte förts om till 2099 med bokslutsverifikat. */
  const unbookedResult = significant(pnlYear) ? -pnlYear : 0;
  /** Tidigare års resultat som aldrig fördes om till eget kapital. */
  const earlierUnbookedResult = significant(pnlEarlier) ? -pnlEarlier : 0;
  const equitySideTotal = liabilitiesTotal + equityTotal + unbookedResult + earlierUnbookedResult;

  return {
    revenue, expense, assets, liabilities, equity,
    revenueTotal, expenseTotal, result: revenueTotal - expenseTotal,
    assetsTotal, liabilitiesTotal, equityTotal,
    unbookedResult, earlierUnbookedResult, equitySideTotal,
    diff: assetsTotal - equitySideTotal,
  };
}

/** Verifikatlistan öppnar på innevarande år; är det arkiverat väljs nästa öppna år. */
export function defaultVoucherYear(currentYear: number, archivedYears: number[] = []): string {
  const archived = new Set(archivedYears);
  let year = currentYear;
  while (archived.has(year)) year++;
  return String(year);
}
