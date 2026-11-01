export type FinanceLine = { account_number: string; account_type: string; debit: number | string; credit: number | string; voucher_date: string };

export function monthlyFinance(year: number, lines: FinanceLine[]) {
  const months = Array.from({ length: 12 }, (_, i) => ({
    month: `${year}-${String(i + 1).padStart(2, "0")}`,
    label: new Date(Date.UTC(year, i, 1)).toLocaleDateString("sv-SE", { month: "short", timeZone: "UTC" }),
    revenue: 0, costs: 0, result: 0, entries: 0,
  }));
  for (const line of lines) {
    const row = months.find(m => m.month === line.voucher_date.slice(0, 7));
    // BAS classes 3–7 are operating activity; class 8 is financial items, tax and appropriations.
    if (!row || !/^[3-7]\d{3}$/.test(line.account_number)) continue;
    const debit = Math.round(Number(line.debit) * 100);
    const credit = Math.round(Number(line.credit) * 100);
    if (!Number.isFinite(debit) || !Number.isFinite(credit)) throw new Error("Ogiltigt bokföringsbelopp");
    if (line.account_type === "revenue") row.revenue += credit - debit;
    else if (line.account_type === "expense") row.costs += debit - credit;
    else continue;
    row.entries++;
  }
  return months.map(m => ({ ...m, revenue: m.revenue / 100, costs: m.costs / 100, result: (m.revenue - m.costs) / 100 }));
}