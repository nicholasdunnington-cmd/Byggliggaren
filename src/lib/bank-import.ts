import { buildQuickPosting, defaultQuickVat, quickAccounts, type QuickLine } from "./bookkeeping-quick";

/** Bank statement import: the statement is the basis for the month's vouchers, the ledger is never altered by matching. */
export type BankCsvRow = { date: string; text: string; amountOre: number; balanceOre: number | null; fingerprint: string };
export type BankCsv = { rows: BankCsvRow[]; closingDate: string | null; closingBalanceOre: number | null };

const DATE_HEADERS = ["bokföringsdatum", "bokforingsdatum", "datum", "transaktionsdatum", "date", "booking date", "dato"];
const TEXT_HEADERS = ["text", "beskrivning", "description", "titel", "title", "mottagare", "namn", "name", "meddelande", "tekst"];
const AMOUNT_HEADERS = ["belopp", "amount", "beløb", "summa"];
const BALANCE_HEADERS = ["saldo", "balans", "balance"];
const TIME_HEADERS = ["tid", "time", "klockslag"];
const ID_HEADERS = ["transaktions-id", "transaktionsid", "transaktions id", "transaction id", "transaction-id", "id"];

function splitCsv(text: string, delimiter: string): string[][] {
  const out: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((c) => c.trim() !== "")) out.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== "")) out.push(row);
  return out;
}

function parseDate(value: string): string | null {
  const v = value.trim();
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(v);
  if (m) return `${m[1]}-${m[2]!.padStart(2, "0")}-${m[3]!.padStart(2, "0")}`;
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/.exec(v);
  if (m) return `${m[3]}-${m[2]!.padStart(2, "0")}-${m[1]!.padStart(2, "0")}`;
  return null;
}

/** Accepts "-1 234,56", "1.234,56", "1,234.56" and "-170.34"; returns öre. */
export function parseBankAmount(value: string): number | null {
  let v = value.replace(/[\s\u00a0]/g, "").replace(/[\u2212\u2013]/g, "-").replace(/[^\d,.\-+]/g, "");
  if (!/\d/.test(v)) return null;
  const negative = v.startsWith("-") || v.endsWith("-");
  v = v.replace(/[-+]/g, "");
  const lastSep = Math.max(v.lastIndexOf(","), v.lastIndexOf("."));
  let whole = v;
  let decimals = "";
  if (lastSep >= 0) {
    const tail = v.slice(lastSep + 1);
    const separators = v.replace(/\d/g, "");
    const onlyThousands = tail.length === 3 && new Set(separators).size === 1;
    if (!onlyThousands) { whole = v.slice(0, lastSep); decimals = tail; }
  }
  whole = whole.replace(/[,.]/g, "");
  if (!/^\d*$/.test(whole) || !/^\d{0,2}$/.test(decimals)) return null;
  const ore = Number(whole || "0") * 100 + Number(decimals.padEnd(2, "0") || "0");
  return negative ? -ore : ore;
}

export function parseBankCsv(input: string): BankCsv {
  const text = input.replace(/^\uFEFF/, "");
  const firstLine = text.split(/\r?\n/).find((l) => l.trim() !== "") ?? "";
  const delimiter = [";", "\t", ","].map((d) => ({ d, n: firstLine.split(d).length })).sort((a, b) => b.n - a.n)[0]!.d;
  const table = splitCsv(text, delimiter);
  const header = (table[0] ?? []).map((h) => h.trim().toLocaleLowerCase("sv-SE"));
  const find = (names: string[]) => {
    for (const name of names) { const i = header.indexOf(name); if (i >= 0) return i; }
    for (const name of names) { const i = header.findIndex((h) => h.includes(name)); if (i >= 0) return i; }
    return -1;
  };
  const dateCol = find(DATE_HEADERS);
  const amountCol = find(AMOUNT_HEADERS);
  const balanceCol = find(BALANCE_HEADERS);
  const timeCol = TIME_HEADERS.map((n) => header.indexOf(n)).find((i) => i >= 0) ?? -1;
  const idCol = ID_HEADERS.map((n) => header.indexOf(n)).find((i) => i >= 0) ?? -1;
  const textCols = TEXT_HEADERS.map((n) => header.indexOf(n)).filter((i) => i >= 0);
  if (dateCol < 0 || amountCol < 0 || !textCols.length) {
    throw new Error("Hittade inte kolumnerna datum, text och belopp i filen");
  }
  const seen = new Map<string, number>();
  const rows: (BankCsvRow & { time: string })[] = [];
  for (const cells of table.slice(1)) {
    const date = parseDate(cells[dateCol] ?? "");
    const amountOre = parseBankAmount(cells[amountCol] ?? "");
    if (!date || amountOre === null || amountOre === 0) continue;
    const label = textCols.map((i) => (cells[i] ?? "").trim()).find((t) => t) ?? "Banktransaktion";
    const balanceOre = balanceCol >= 0 ? parseBankAmount(cells[balanceCol] ?? "") : null;
    const key = `${date}|${amountOre}|${label.toLocaleLowerCase("sv-SE")}`;
    const n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    // The occurrence counter keeps two identical purchases on one day apart, while a re-import stays a no-op.
    // The bank's own transaction id, when the file has one, identifies the row across overlapping exports.
    const bankId = idCol >= 0 ? (cells[idCol] ?? "").trim() : "";
    const time = timeCol >= 0 ? (cells[timeCol] ?? "").trim() : "";
    rows.push({ date, time, text: label, amountOre, balanceOre, fingerprint: bankId ? `id:${bankId}` : `${key}|${n}` });
  }
  if (!rows.length) throw new Error("Filen innehåller inga transaktioner");
  const first = rows[0]!;
  const last = rows[rows.length - 1]!;
  const closing = `${first.date} ${first.time}` > `${last.date} ${last.time}` ? first : last;
  rows.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  return { rows: rows.map(({ time: _time, ...r }) => r), closingDate: closing.date, closingBalanceOre: closing.balanceOre };
}

type MatchRow = { id: string; date: string; amountOre: number; voucherId: string | null };
type MatchVoucher = { id: string; voucher_date: string };
type MatchLine = { voucher_id: string; account_number: string; debit: number; credit: number };

const dayDiff = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) / 86_400_000;

/** Pairs each bank row with at most one voucher (same amount on the bank account, dates within the window). */
export function matchBankRows(rows: MatchRow[], vouchers: MatchVoucher[], lines: MatchLine[], account = "1931", windowDays = 4): Map<string, string> {
  const net = new Map<string, number>();
  for (const l of lines) {
    if (l.account_number !== account) continue;
    net.set(l.voucher_id, (net.get(l.voucher_id) ?? 0) + Math.round((Number(l.debit) - Number(l.credit)) * 100));
  }
  const dates = new Map(vouchers.map((v) => [v.id, v.voucher_date]));
  const result = new Map<string, string>();
  const used = new Set<string>();
  for (const r of rows) {
    if (r.voucherId && dates.has(r.voucherId)) { result.set(r.id, r.voucherId); used.add(r.voucherId); }
  }
  for (const r of [...rows].sort((a, b) => a.date.localeCompare(b.date))) {
    if (result.has(r.id)) continue;
    let best: { id: string; diff: number } | null = null;
    for (const [voucherId, amount] of net) {
      if (amount !== r.amountOre || used.has(voucherId)) continue;
      const diff = dayDiff(dates.get(voucherId) ?? "", r.date);
      if (!(diff <= windowDays)) continue;
      if (!best || diff < best.diff) best = { id: voucherId, diff };
    }
    if (best) { result.set(r.id, best.id); used.add(best.id); }
  }
  return result;
}

export type BankChoice = { id: string; name: string; lines: { account_number: string; is_debit: boolean }[] };

/** Earlier incoming bookings (bank debit against one other account), newest first, as suggestions for deposits. */
export function incomingChoices(vouchers: (MatchVoucher & { description: string; voucher_number: number })[], lines: MatchLine[], account = "1931"): BankChoice[] {
  const names = new Set<string>();
  const out: BankChoice[] = [];
  const ordered = [...vouchers].sort((a, b) => b.voucher_date.localeCompare(a.voucher_date) || b.voucher_number - a.voucher_number);
  for (const v of ordered) {
    const active = lines.filter((l) => l.voucher_id === v.id && (Number(l.debit) > 0 || Number(l.credit) > 0));
    const bank = active.find((l) => l.account_number === account);
    const other = active.filter((l) => l.account_number !== account);
    const only = other[0];
    if (!bank || Number(bank.debit) <= 0 || other.length !== 1 || !only || Number(only.credit) <= 0) continue;
    const key = `${v.description.trim().toLocaleLowerCase("sv-SE")}|${only.account_number}`;
    if (!v.description.trim() || names.has(key)) continue;
    names.add(key);
    out.push({ id: `in:${v.id}`, name: v.description.trim(), lines: [{ account_number: account, is_debit: true }, { account_number: only.account_number, is_debit: false }] });
  }
  return out;
}

const GENERIC = new Set(["betalning", "avgift", "kortköp", "köp", "kort", "till", "från", "överföring", "kostnader", "övriga"]);

/** Recognises a bank text by a distinctive word shared with an earlier booking's name; no match means no guess. */
export function suggestChoice<T extends { name: string }>(bankText: string, choices: T[]): T | null {
  const tokens = bankText.toLocaleLowerCase("sv-SE").split(/[^\p{L}]+/u).filter((t) => t.length >= 4 && !GENERIC.has(t));
  let best: { choice: T; len: number } | null = null;
  for (const choice of choices) {
    const words = choice.name.toLocaleLowerCase("sv-SE").split(/[^\p{L}]+/u);
    for (const t of tokens) {
      if (words.includes(t) && (!best || t.length > best.len)) best = { choice, len: t.length };
    }
  }
  return best?.choice ?? null;
}

/** Draft voucher lines for one bank row; the bank line always carries the exact statement amount. */
export function buildBankPosting(amountOre: number, choice: BankChoice, account = "1931"): QuickLine[] {
  const amount = (Math.abs(amountOre) / 100).toFixed(2);
  if (amountOre < 0) {
    if (quickAccounts(choice.lines)?.bank !== account) throw new Error("Förslaget gäller ett annat bankkonto");
    return buildQuickPosting(amount, choice.lines, defaultQuickVat(choice.lines));
  }
  const other = choice.lines.filter((l) => l.account_number !== account);
  const only = other[0];
  if (other.length !== 1 || !only || only.is_debit) throw new Error("Insättningen behöver bokföras manuellt");
  return [
    { account_number: account, debit: amount, credit: "" },
    { account_number: only.account_number, debit: "", credit: amount },
  ];
}

/** The statement's closing balance: the last day's row that no other row on that day follows. */
export function closingBalance(rows: { date: string; amountOre: number; balanceOre: number | null }[]): { date: string; balanceOre: number } | null {
  const withBalance = rows.filter((r) => r.balanceOre !== null);
  const date = withBalance.reduce((d, r) => (r.date > d ? r.date : d), "");
  const day = withBalance.filter((r) => r.date === date);
  const last = day.filter((x) => !day.some((y) => y !== x && y.balanceOre! - y.amountOre === x.balanceOre));
  const only = last[0];
  return last.length === 1 && only ? { date, balanceOre: only.balanceOre! } : null;
}
