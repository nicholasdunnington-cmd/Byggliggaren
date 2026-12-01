import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { CheckCircle2, Loader2, Paperclip, Pencil, Trash2, Upload } from "lucide-react";
import {
  buildBankPosting, closingBalance, incomingChoices, matchBankRows, parseBankCsv, suggestChoice, type BankChoice,
} from "@/lib/bank-import";
import { quickAccounts, type QuickLine } from "@/lib/bookkeeping-quick";

const BANK = "1931";
const MANUAL = "manual";

type Voucher = { id: string; voucher_number: number; voucher_date: string; description: string; attachment_path: string | null };
type Line = { voucher_id: string; account_number: string; debit: number; credit: number };
type BankRow = { id: string; booking_date: string; description: string; amount: number; balance: number | null; voucher_id: string | null };
type RowDraft = { choiceId?: string; text?: string | undefined; file?: File | null };

export type BankPrefill = { date: string; description: string; lines: QuickLine[] };

const money = (n: number) => n.toLocaleString("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ore = (n: number) => Math.round(Number(n) * 100);

export function BankImport({ vouchers, lines, accountNumbers, outgoingChoices, onOpenInForm }: {
  vouchers: Voucher[];
  lines: Line[];
  accountNumbers: string[];
  outgoingChoices: BankChoice[];
  onOpenInForm: (prefill: BankPrefill) => void;
}) {
  const qc = useQueryClient();
  const [importing, setImporting] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [month, setMonth] = useState("");
  const [drafts, setDrafts] = useState<Record<string, RowDraft>>({});

  const rowsQ = useQuery({
    queryKey: ["bk-bank-rows"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookkeeping_bank_rows")
        .select("id, booking_date, description, amount, balance, voucher_id")
        .eq("account_number", BANK)
        .order("booking_date")
        .order("created_at");
      if (error) throw error;
      return (data ?? []) as BankRow[];
    },
  });
  const rows = rowsQ.data ?? [];

  const months = useMemo(() => Array.from(new Set(rows.map((r) => r.booking_date.slice(0, 7)))).sort().reverse(), [rows]);
  const activeMonth = months.includes(month) ? month : months[0] ?? "";
  const monthRows = rows.filter((r) => r.booking_date.startsWith(activeMonth));

  const matches = useMemo(
    () => matchBankRows(rows.map((r) => ({ id: r.id, date: r.booking_date, amountOre: ore(r.amount), voucherId: r.voucher_id })), vouchers, lines, BANK),
    [rows, vouchers, lines],
  );
  const voucherById = useMemo(() => new Map(vouchers.map((v) => [v.id, v])), [vouchers]);

  const outgoing = useMemo(() => outgoingChoices.filter((c) => quickAccounts(c.lines)?.bank === BANK), [outgoingChoices]);
  const incoming = useMemo(() => incomingChoices(vouchers, lines, BANK), [vouchers, lines]);
  const choicesFor = (r: BankRow) => (r.amount < 0 ? outgoing : incoming);
  const choiceFor = (r: BankRow) => {
    const id = drafts[r.id]?.choiceId;
    if (id === MANUAL) return null;
    return id ? choicesFor(r).find((c) => c.id === id) ?? null : suggestChoice(r.description, choicesFor(r));
  };
  const textFor = (r: BankRow) => drafts[r.id]?.text ?? choiceFor(r)?.name ?? r.description;
  const patch = (id: string, p: RowDraft) => setDrafts((d) => ({ ...d, [id]: { ...d[id], ...p } }));

  const open = monthRows.filter((r) => !matches.has(r.id));
  const closing = closingBalance(monthRows.map((r) => ({ date: r.booking_date, amountOre: ore(r.amount), balanceOre: r.balance === null ? null : ore(r.balance) })));
  const booked = closing
    ? lines.reduce((s, l) => {
        const d = voucherById.get(l.voucher_id)?.voucher_date;
        return l.account_number === BANK && d && d <= closing.date ? s + ore(l.debit) - ore(l.credit) : s;
      }, 0)
    : 0;

  async function importFile(file: File | undefined) {
    if (!file) return;
    setImporting(true);
    try {
      const parsed = parseBankCsv(await file.text());
      const { data: userData } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from("bookkeeping_bank_rows")
        .upsert(
          parsed.rows.map((r) => ({
            account_number: BANK, booking_date: r.date, description: r.text.slice(0, 300), amount: r.amountOre / 100,
            balance: r.balanceOre === null ? null : r.balanceOre / 100, fingerprint: `${BANK}|${r.fingerprint}`,
            created_by: userData.user?.id ?? null,
          })),
          { onConflict: "fingerprint", ignoreDuplicates: true },
        )
        .select("id");
      if (error) throw error;
      const added = data?.length ?? 0;
      toast.success(added ? `${added} nya banktransaktioner inlästa` : "Alla transaktioner i filen var redan inlästa");
      const latest = parsed.rows[parsed.rows.length - 1]?.date.slice(0, 7);
      if (latest) setMonth(latest);
      await qc.invalidateQueries({ queryKey: ["bk-bank-rows"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Kunde inte läsa filen");
    } finally {
      setImporting(false);
    }
  }

  function postingFor(r: BankRow): QuickLine[] | null {
    const choice = choiceFor(r);
    if (!choice) return null;
    try { return buildBankPosting(ore(r.amount), choice, BANK); } catch { return null; }
  }

  async function post(r: BankRow) {
    const posting = postingFor(r);
    if (!posting) return toast.error("Välj ett bokföringsförslag eller öppna raden i formuläret");
    if (posting.some((l) => !accountNumbers.includes(l.account_number))) return toast.error("Ett konto i förslaget saknas i kontoplanen");
    const description = textFor(r).trim();
    if (!description) return toast.error("Ange beskrivning");
    setBusy(r.id);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) throw new Error("Ingen inloggad användare");
      const file = drafts[r.id]?.file;
      let attachmentPath: string | null = null;
      if (file) {
        const ext = file.name.split(".").pop()?.toLowerCase() || "png";
        attachmentPath = `voucher-${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("bookkeeping-attachments").upload(attachmentPath, file, { upsert: false });
        if (upErr) throw upErr;
      }
      const { data: voucher, error: vErr } = await supabase
        .from("bookkeeping_vouchers")
        .insert({ voucher_date: r.booking_date, description, attachment_path: attachmentPath, created_by: userId })
        .select("id, voucher_number")
        .single();
      if (vErr) throw vErr;
      const { error: lErr } = await supabase.from("bookkeeping_voucher_lines").insert(
        posting.map((l) => ({ voucher_id: voucher.id, account_number: l.account_number, debit: Number(l.debit) || 0, credit: Number(l.credit) || 0 })),
      );
      if (lErr) {
        // Never leave a numbered voucher without its lines.
        await supabase.from("bookkeeping_vouchers").delete().eq("id", voucher.id);
        throw lErr;
      }
      await supabase.from("bookkeeping_bank_rows").update({ voucher_id: voucher.id }).eq("id", r.id);
      toast.success(`Verifikat V${voucher.voucher_number} sparat`);
      await Promise.all(["bk-vouchers", "bk-voucher-lines", "bk-bank-rows"].map((k) => qc.invalidateQueries({ queryKey: [k] })));
    } catch (e) {
      toast.error((e as Error).message || "Kunde inte spara verifikatet");
    } finally {
      setBusy(null);
    }
  }

  async function remove(r: BankRow) {
    if (!window.confirm("Ta bort raden från importen? Inget verifikat påverkas.")) return;
    const { error } = await supabase.from("bookkeeping_bank_rows").delete().eq("id", r.id);
    if (error) return toast.error(error.message);
    await qc.invalidateQueries({ queryKey: ["bk-bank-rows"] });
  }

  // For a payment that is part of a voucher with another total; only the import row changes, never the voucher.
  async function linkExisting(r: BankRow, voucherId: string) {
    const { error } = await supabase.from("bookkeeping_bank_rows").update({ voucher_id: voucherId }).eq("id", r.id);
    if (error) return toast.error(error.message);
    await qc.invalidateQueries({ queryKey: ["bk-bank-rows"] });
  }
  const nearbyVouchers = (r: BankRow) =>
    vouchers
      .filter((v) => Math.abs(Date.parse(v.voucher_date) - Date.parse(r.booking_date)) <= 45 * 86_400_000)
      .sort((a, b) => b.voucher_date.localeCompare(a.voucher_date) || b.voucher_number - a.voucher_number);

  function openInForm(r: BankRow) {
    const amount = (Math.abs(ore(r.amount)) / 100).toFixed(2);
    const fallback: QuickLine[] = [
      { account_number: BANK, debit: r.amount > 0 ? amount : "", credit: r.amount < 0 ? amount : "" },
      { account_number: "", debit: r.amount < 0 ? amount : "", credit: r.amount > 0 ? amount : "" },
    ];
    onOpenInForm({ date: r.booking_date, description: textFor(r), lines: postingFor(r) ?? fallback });
  }

  return (
    <Card className="mb-4">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Kontoutdrag från Lunar</CardTitle>
        <CardDescription>
          Läs in månadens CSV-fil. Varje transaktion blir ett utkast med datum, text och belopp – bifoga kvittot och bokför.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm" disabled={importing}>
            <label className="cursor-pointer">
              {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              Läs in kontoutdrag (CSV)
              <input
                type="file" accept=".csv,text/csv,text/plain" className="sr-only" aria-label="Läs in kontoutdrag (CSV)"
                onChange={(e) => { void importFile(e.target.files?.[0]); e.target.value = ""; }}
              />
            </label>
          </Button>
          {months.length > 0 && (
            <Select value={activeMonth} onValueChange={setMonth}>
              <SelectTrigger className="h-9 w-36" aria-label="Månad"><SelectValue /></SelectTrigger>
              <SelectContent>{months.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
            </Select>
          )}
          {monthRows.length > 0 && (
            <span className="text-muted-foreground">
              {monthRows.length - open.length} av {monthRows.length} bokförda{open.length ? ` · ${open.length} kvar` : ""}
            </span>
          )}
        </div>

        {rowsQ.isLoading && <p className="text-muted-foreground">Hämtar…</p>}
        {!rowsQ.isLoading && rows.length === 0 && <p className="text-muted-foreground">Inget kontoutdrag inläst ännu.</p>}

        {closing && (
          <div className="rounded-md border p-3">
            <div className="flex justify-between gap-3"><span>Saldo enligt kontoutdraget {closing.date}</span><span className="tabular-nums">{money(closing.balanceOre / 100)} kr</span></div>
            <div className="flex justify-between gap-3"><span>Bokfört på {BANK} t.o.m. samma dag</span><span className="tabular-nums">{money(booked / 100)} kr</span></div>
            <div className={`flex justify-between gap-3 font-medium ${closing.balanceOre === booked ? "text-success" : "text-destructive"}`}>
              <span>Differens</span><span className="tabular-nums">{money((closing.balanceOre - booked) / 100)} kr</span>
            </div>
          </div>
        )}

        <ul className="divide-y rounded-md border">
          {monthRows.map((r) => {
            const voucher = voucherById.get(matches.get(r.id) ?? "");
            const choices = choicesFor(r);
            const choice = choiceFor(r);
            const posting = voucher ? null : postingFor(r);
            const file = drafts[r.id]?.file;
            return (
              <li key={r.id} className="space-y-2 p-3" data-testid="bank-row">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{r.description}</p>
                    <p className="text-xs text-muted-foreground">{r.booking_date}</p>
                  </div>
                  <span className={`shrink-0 tabular-nums font-medium ${r.amount < 0 ? "" : "text-success"}`}>{money(Number(r.amount))} kr</span>
                </div>
                {voucher ? (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Badge variant="secondary" className="gap-1"><CheckCircle2 className="h-3 w-3" />Bokförd V{voucher.voucher_number}</Badge>
                    <span className="min-w-0 truncate text-muted-foreground">{voucher.description}</span>
                    {r.amount < 0 && !voucher.attachment_path && <Badge variant="outline">Underlag saknas</Badge>}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Select value={drafts[r.id]?.choiceId ?? choice?.id ?? MANUAL} onValueChange={(v) => patch(r.id, { choiceId: v, text: undefined })}>
                        <SelectTrigger aria-label="Bokföringsförslag"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value={MANUAL}>Välj bokföringsförslag…</SelectItem>
                          {choices.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Input aria-label="Beskrivning" value={textFor(r)} onChange={(e) => patch(r.id, { text: e.target.value })} />
                    </div>
                    {posting && (
                      <p className="text-xs text-muted-foreground">
                        {posting.map((l) => `${l.account_number} ${l.debit ? `D ${money(Number(l.debit))}` : `K ${money(Number(l.credit))}`}`).join(" · ")}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      <Button asChild variant="outline" size="sm">
                        <label className="cursor-pointer">
                          <Paperclip className="h-4 w-4" />
                          <span className="max-w-40 truncate">{file ? file.name : "Bifoga kvitto"}</span>
                          <input
                            type="file" accept="image/*,application/pdf" className="sr-only" aria-label="Bifoga kvitto"
                            onChange={(e) => patch(r.id, { file: e.target.files?.[0] ?? null })}
                          />
                        </label>
                      </Button>
                      <Button size="sm" disabled={!posting || busy !== null} onClick={() => void post(r)}>
                        {busy === r.id && <Loader2 className="h-4 w-4 animate-spin" />}Bokför
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => openInForm(r)}><Pencil className="h-4 w-4" />Ändra kontering</Button>
                      <Select value="" onValueChange={(v) => void linkExisting(r, v)}>
                        <SelectTrigger className="h-9 w-auto gap-1 border-0 px-2 shadow-none" aria-label="Redan bokförd i ett verifikat">
                          <SelectValue placeholder="Redan bokförd…" />
                        </SelectTrigger>
                        <SelectContent>
                          {nearbyVouchers(r).map((v) => (
                            <SelectItem key={v.id} value={v.id}>V{v.voucher_number} · {v.voucher_date} · {v.description}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button variant="ghost" size="icon" aria-label="Ta bort raden från importen" onClick={() => void remove(r)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
