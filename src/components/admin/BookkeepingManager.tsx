import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  BookOpen, Coins, ExternalLink, FileDown, FileSpreadsheet, Handshake, Landmark, Loader2, Paperclip, Pencil, PieChart, Plus,
  Receipt, RefreshCw, Scale, ScrollText, Search, Trash2,
} from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import {
  getBankReconciliation, getStripeBalanceSummary, saveBankReconciliation,
} from "@/lib/bookkeeping-reconcile.functions";
import { getStripeEnvironment } from "@/lib/stripe";
import { RevenueJournals } from "@/components/admin/RevenueJournals";
import { BokioBilling } from "@/components/admin/BokioBilling";
import { BankImport, type BankPrefill } from "@/components/admin/BankImport";
import { buildQuickPosting, defaultQuickVat, recurringPostingChoices, quickAccounts, type QuickVat } from "@/lib/bookkeeping-quick";
import { AnnualClosing, type ClosingPrefill } from "@/components/admin/AnnualClosing";
import { VOUCHER_TYPES, vatSettlementLines, voucherTypeLabel, type VoucherType } from "@/lib/k2-report";
import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis, ResponsiveContainer } from "recharts";




type Account = {
  id: string;
  account_number: string;
  name: string;
  account_type: string;
};

type VoucherLine = {
  id: string;
  voucher_id: string;
  account_number: string;
  debit: number;
  credit: number;
};

type Voucher = {
  id: string;
  voucher_number: number;
  voucher_date: string;
  description: string;
  attachment_path: string | null;
  created_at: string;
  voucher_type: string;
};

type Template = { id: string; name: string; description: string | null };
type TemplateLine = { id: string; template_id: string; account_number: string; is_debit: boolean; sort_order: number };

type DraftLine = { account_number: string; debit: string; credit: string };

const money = (n: number) =>
  Number(n || 0).toLocaleString("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const TYPE_LABEL: Record<string, string> = {
  asset: "Tillgång",
  liability: "Skuld",
  equity: "Eget kapital",
  revenue: "Intäkt",
  expense: "Kostnad",
};

const MONTHS_SV = [
  "Januari", "Februari", "Mars", "April", "Maj", "Juni",
  "Juli", "Augusti", "September", "Oktober", "November", "December",
];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function BookkeepingManager() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [voucherYear, setVoucherYear] = useState("all");
  const [typeFilter, setTypeFilter] = useState<"all" | VoucherType>("all");
  const [voucherType, setVoucherType] = useState<VoucherType>("lopande");
  const [editType, setEditType] = useState<VoucherType>("lopande");
  const [tab, setTab] = useState("vouchers");
  const [openVoucher, setOpenVoucher] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [monthKey, setMonthKey] = useState(() => new Date().toISOString().slice(0, 7));
  const [reportYear, setReportYear] = useState(() => String(new Date().getFullYear()));
  const [vatPeriodType, setVatPeriodType] = useState<"month" | "quarter" | "year">("month");
  const [vatMonth, setVatMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [vatQuarter, setVatQuarter] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-Q${Math.floor(d.getMonth() / 3) + 1}`;
  });
  const [vatYear, setVatYear] = useState(() => String(new Date().getFullYear()));
  const [attachment, setAttachment] = useState<{ url: string; name: string; isPdf: boolean } | null>(null);
  const [attachmentLoading, setAttachmentLoading] = useState<string | null>(null);


  // Nytt verifikat
  const [date, setDate] = useState(todayIso());
  const [description, setDescription] = useState("");
  const [templateId, setTemplateId] = useState<string>("");
  const [paidAmount, setPaidAmount] = useState("");
  const [quickVat, setQuickVat] = useState<QuickVat>("none");
  const [quickReady, setQuickReady] = useState(false);
  const [lines, setLines] = useState<DraftLine[]>([
    { account_number: "", debit: "", credit: "" },
    { account_number: "", debit: "", credit: "" },
  ]);
  const [file, setFile] = useState<File | null>(null);
  const [reverseCharge, setReverseCharge] = useState(false);
  const [saving, setSaving] = useState(false);

  // Redigera verifikat
  const [editVoucher, setEditVoucher] = useState<Voucher | null>(null);
  const [editDate, setEditDate] = useState(todayIso());
  const [editDescription, setEditDescription] = useState("");
  const [editLines, setEditLines] = useState<DraftLine[]>([]);
  const [editReverseCharge, setEditReverseCharge] = useState(false);

  const [editFile, setEditFile] = useState<File | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const accountsQ = useQuery({
    queryKey: ["bk-accounts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookkeeping_accounts")
        .select("id, account_number, name, account_type")
        .order("account_number");
      if (error) throw error;
      return data as Account[];
    },
  });

  const vouchersQ = useQuery({
    queryKey: ["bk-vouchers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookkeeping_vouchers")
        .select("id, voucher_number, voucher_date, description, attachment_path, created_at, voucher_type")
        .order("voucher_date", { ascending: false }).order("voucher_number", { ascending: false });
      if (error) throw error;
      return data as Voucher[];
    },
  });

  const linesQ = useQuery({
    queryKey: ["bk-voucher-lines"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookkeeping_voucher_lines")
        .select("id, voucher_id, account_number, debit, credit");
      if (error) throw error;
      return data as VoucherLine[];
    },
  });

  const templatesQ = useQuery({
    queryKey: ["bk-templates"],
    queryFn: async () => {
      const [{ data: t, error: e1 }, { data: tl, error: e2 }] = await Promise.all([
        supabase.from("bookkeeping_templates").select("id, name, description").order("name"),
        supabase
          .from("bookkeeping_template_lines")
          .select("id, template_id, account_number, is_debit, sort_order")
          .order("sort_order"),
      ]);
      if (e1) throw e1;
      if (e2) throw e2;
      return { templates: (t ?? []) as Template[], templateLines: (tl ?? []) as TemplateLine[] };
    },
  });

  const accounts = accountsQ.data ?? [];
  const accountName = (nr: string) => accounts.find((a) => a.account_number === nr)?.name ?? "";
  const vouchers = vouchersQ.data ?? [];
  const allLines = linesQ.data ?? [];

  const linesByVoucher = useMemo(() => {
    const m = new Map<string, VoucherLine[]>();
    for (const l of allLines) {
      if (!m.has(l.voucher_id)) m.set(l.voucher_id, []);
      m.get(l.voucher_id)!.push(l);
    }
    return m;
  }, [allLines]);

  const filteredVouchers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const selectedYear = voucherYear === "all" ? vouchers : vouchers.filter((v) => v.voucher_date.startsWith(voucherYear));
    const typed = typeFilter === "all" ? selectedYear : selectedYear.filter((v) => (v.voucher_type || "lopande") === typeFilter);
    if (!q) return typed;
    return typed.filter(
      (v) =>
        v.description.toLowerCase().includes(q) ||
        String(v.voucher_number).includes(q) ||
        v.voucher_date.includes(q),
    );
  }, [vouchers, search, typeFilter, voucherYear]);

  const balances = useMemo(() => {
    const m = new Map<string, { debit: number; credit: number }>();
    for (const l of allLines) {
      const cur = m.get(l.account_number) ?? { debit: 0, credit: 0 };
      cur.debit += Number(l.debit || 0);
      cur.credit += Number(l.credit || 0);
      m.set(l.account_number, cur);
    }
    return Array.from(m.entries())
      .map(([account_number, v]) => ({
        account_number,
        name: accountName(account_number),
        type: accounts.find((a) => a.account_number === account_number)?.account_type ?? "",
        ...v,
        saldo: v.debit - v.credit,
      }))
      .sort((a, b) => a.account_number.localeCompare(b.account_number));
  }, [allLines, accounts]);

  const totalDebit = balances.reduce((s, b) => s + b.debit, 0);
  const totalCredit = balances.reduce((s, b) => s + b.credit, 0);
  const inBalance = Math.abs(totalDebit - totalCredit) < 0.005;

  const monthOptions = useMemo(() => {
    const keys = new Set(vouchers.map((v) => v.voucher_date.slice(0, 7)));
    keys.add(new Date().toISOString().slice(0, 7));
    return Array.from(keys).sort().reverse();
  }, [vouchers]);

  const yearOptions = useMemo(() => {
    const years = new Set(vouchers.map((v) => v.voucher_date.slice(0, 4)));
    years.add(String(new Date().getFullYear()));
    years.add(String(new Date().getFullYear() + 1));
    return Array.from(years).sort().reverse();
  }, [vouchers]);

  // Resultat- och balansräkning för valt räkenskapsår
  const report = useMemo(() => {
    const voucherYear = new Map(vouchers.map((v) => [v.id, v.voucher_date.slice(0, 4)]));
    const accByNr = new Map(accounts.map((a) => [a.account_number, a]));
    const sums = new Map<string, number>(); // saldo debet-kredit inom året
    for (const l of allLines) {
      if (voucherYear.get(l.voucher_id) !== reportYear) continue;
      const cur = sums.get(l.account_number) ?? 0;
      sums.set(l.account_number, cur + Number(l.debit || 0) - Number(l.credit || 0));
    }
    const group = (types: string[], signFlip: boolean) =>
      Array.from(sums.entries())
        .filter(([nr]) => types.includes(accByNr.get(nr)?.account_type ?? ""))
        .map(([nr, saldo]) => ({
          account_number: nr,
          name: accByNr.get(nr)?.name ?? "",
          amount: signFlip ? -saldo : saldo,
        }))
        .filter((r) => Math.abs(r.amount) >= 0.005)
        .sort((a, b) => a.account_number.localeCompare(b.account_number));

    const revenue = group(["revenue"], true);
    const expense = group(["expense"], false);
    const assets = group(["asset"], false);
    const liabilities = group(["liability"], true);
    const equity = group(["equity"], true);

    const sum = (rows: { amount: number }[]) => rows.reduce((s, r) => s + r.amount, 0);
    const revenueTotal = sum(revenue);
    const expenseTotal = sum(expense);
    const result = revenueTotal - expenseTotal;
    const assetsTotal = sum(assets);
    const liabilitiesTotal = sum(liabilities);
    const equityTotal = sum(equity);
    const equitySideTotal = liabilitiesTotal + equityTotal + result;

    return {
      revenue, expense, assets, liabilities, equity,
      revenueTotal, expenseTotal, result,
      assetsTotal, liabilitiesTotal, equityTotal, equitySideTotal,
      diff: assetsTotal - equitySideTotal,
    };
  }, [allLines, vouchers, accounts, reportYear]);

  // ---- Momsrapport (Skatteverkets momsdeklaration) ----
  const quarterOptions = useMemo(() => {
    const keys = new Set<string>();
    for (const v of vouchers) {
      const y = v.voucher_date.slice(0, 4);
      const q = Math.floor((Number(v.voucher_date.slice(5, 7)) - 1) / 3) + 1;
      keys.add(`${y}-Q${q}`);
    }
    const d = new Date();
    keys.add(`${d.getFullYear()}-Q${Math.floor(d.getMonth() / 3) + 1}`);
    return Array.from(keys).sort().reverse();
  }, [vouchers]);

  const vat = useMemo(() => {
    let label = "";
    let inPeriod: (date: string) => boolean;
    if (vatPeriodType === "month") {
      label = `${MONTHS_SV[Number(vatMonth.slice(5, 7)) - 1]} ${vatMonth.slice(0, 4)}`;
      inPeriod = (d) => d.slice(0, 7) === vatMonth;
    } else if (vatPeriodType === "quarter") {
      const [y, q] = vatQuarter.split("-Q");
      const qn = Number(q);
      label = `Kvartal ${qn} ${y}`;
      inPeriod = (d) =>
        d.slice(0, 4) === y && Math.floor((Number(d.slice(5, 7)) - 1) / 3) + 1 === qn;
    } else {
      label = `Helår ${vatYear}`;
      inPeriod = (d) => d.slice(0, 4) === vatYear;
    }

    const voucherDate = new Map(vouchers.map((v) => [v.id, v.voucher_date]));
    const settlementIds = new Set(vouchers.filter((v) => v.voucher_type === "moms").map((v) => v.id));
    // net = debet - kredit per konto inom perioden. Momsredovisningsverifikat tömmer bara momskontona
    // och hålls utanför rutorna; netAll tar med dem så att en redan omförd period inte förs om igen.
    const net = new Map<string, number>();
    const netAll = new Map<string, number>();
    for (const l of allLines) {
      const d = voucherDate.get(l.voucher_id);
      if (!d || !inPeriod(d)) continue;
      const value = Number(l.debit || 0) - Number(l.credit || 0);
      netAll.set(l.account_number, (netAll.get(l.account_number) ?? 0) + value);
      if (settlementIds.has(l.voucher_id)) continue;
      net.set(l.account_number, (net.get(l.account_number) ?? 0) + value);
    }
    const debitOf = (nr: string) => net.get(nr) ?? 0;
    const creditOf = (nr: string) => -(net.get(nr) ?? 0);

    // Ruta 05: momspliktig försäljning exkl. moms — samtliga 3xxx-konton (kredit)
    const salesRows = Array.from(net.entries())
      .filter(([nr]) => /^3\d{3}$/.test(nr))
      .map(([nr, v]) => ({ account_number: nr, name: accountName(nr), amount: -v }))
      .filter((r) => Math.abs(r.amount) >= 0.005)
      .sort((a, b) => a.account_number.localeCompare(b.account_number));

    const box05 = salesRows.reduce((s, r) => s + r.amount, 0);
    const box10 = creditOf("2611");
    const vat2613 = debitOf("2613"); // EU (Irland) – omvänd skattskyldighet
    const vat2614 = debitOf("2614"); // utanför EU (USA)
    const vat2641 = debitOf("2641"); // ingående moms svensk
    const box20 = vat2613 * 4; // underlag = moms / 0,25
    const box21 = vat2614 * 4;
    const box30 = creditOf("2615");
    const box48 = vat2613 + vat2614 + vat2641;
    const box49 = box10 + box30 - box48;

    const rows = [
      { box: "05", label: "Momspliktig försäljning som inte ingår i annan ruta (exkl. moms)", amount: box05 },
      { box: "10", label: "Utgående moms 25 %", amount: box10 },
      { box: "20", label: "Inköp av tjänster från annat EU-land (underlag)", amount: box20 },
      { box: "21", label: "Inköp av tjänster från land utanför EU (underlag)", amount: box21 },
      { box: "30", label: "Utgående moms på inköp i ruta 20 och 21 (omvänd skattskyldighet)", amount: box30 },
      { box: "48", label: "Ingående moms att dra av", amount: box48 },
    ];

    const detail = [
      { account_number: "2611", name: accountName("2611") || "Utgående moms 25 %", amount: box10, box: "10" },
      { account_number: "2613", name: accountName("2613"), amount: vat2613, box: "48 (underlag ruta 20)" },
      { account_number: "2614", name: accountName("2614"), amount: vat2614, box: "48 (underlag ruta 21)" },
      { account_number: "2641", name: accountName("2641"), amount: vat2641, box: "48" },
      { account_number: "2615", name: accountName("2615"), amount: box30, box: "30" },
    ].filter((r) => Math.abs(r.amount) >= 0.005 || r.account_number === "2611");

    return { label, rows, detail, salesRows, box49, settlement: vatSettlementLines(netAll) };
  }, [allLines, vouchers, accounts, vatPeriodType, vatMonth, vatQuarter, vatYear]);



  // ---- Bankavstämning ----
  const fetchStripeBalance = useServerFn(getStripeBalanceSummary);
  const fetchReconciliation = useServerFn(getBankReconciliation);
  const persistReconciliation = useServerFn(saveBankReconciliation);
  const [lunarInput, setLunarInput] = useState("");
  const [savingRecon, setSavingRecon] = useState(false);

  const reconQ = useQuery({
    queryKey: ["bookkeeping", "reconciliation"],
    queryFn: async () => {
      const res = await fetchReconciliation({});
      setLunarInput(res.lunar_balance === null ? "" : String(res.lunar_balance));
      return res;
    },
  });

  const stripeQ = useQuery({
    queryKey: ["bookkeeping", "stripe-balance", reportYear],
    queryFn: () => fetchStripeBalance({ data: { environment: getStripeEnvironment(), year: reportYear } }),
    staleTime: 60_000,
  });

  const bookedLunar = balances.find((b) => b.account_number === "1931")?.saldo ?? 0;
  const bookedStripe = balances.find((b) => b.account_number === "1941")?.saldo ?? 0;
  const bookedStripeFees = balances.find((b) => b.account_number === "6571")?.saldo ?? 0;
  const stripeData = stripeQ.data && stripeQ.data.ok ? stripeQ.data : null;
  const stripeActual = stripeData ? stripeData.available + stripeData.pending : null;
  const lunarActual = reconQ.data?.lunar_balance ?? null;
  const lunarDiff = lunarActual === null ? null : lunarActual - bookedLunar;
  const stripeDiff = stripeActual === null ? null : stripeActual - bookedStripe;
  const accountsReconciled =
    lunarDiff !== null && stripeDiff !== null &&
    Math.abs(lunarDiff) < 0.5 && Math.abs(stripeDiff) < 0.5;

  async function saveLunar(markReconciled: boolean) {
    setSavingRecon(true);
    try {
      const raw = lunarInput.replace(/\s/g, "").replace(",", ".");
      const num = raw === "" ? null : Number(raw);
      if (raw !== "" && Number.isNaN(num)) {
        toast.error("Ange ett giltigt saldo");
        return;
      }
      await persistReconciliation({ data: { lunar_balance: num, stripe_balance: stripeActual, markReconciled } });
      await reconQ.refetch();
      toast.success(markReconciled ? "Konto markerat som avstämt" : "Saldo sparat");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Kunde inte spara");
    } finally {
      setSavingRecon(false);
    }
  }


  const monthVouchers = useMemo(
    () => vouchers.filter((v) => v.voucher_date.startsWith(monthKey)).sort((a, b) => a.voucher_number - b.voucher_number),
    [vouchers, monthKey],
  );

  const monthLabel = (key: string) => {
    const [y, m] = key.split("-");
    return `${MONTHS_SV[Number(m) - 1]} ${y}`;
  };

  const postingChoices = useMemo(() => recurringPostingChoices(
    (templatesQ.data?.templates ?? []).map((t) => ({
      id: t.id, name: t.name,
      lines: (templatesQ.data?.templateLines ?? []).filter((l) => l.template_id === t.id).sort((a, b) => a.sort_order - b.sort_order),
    })), vouchers, allLines,
  ), [templatesQ.data, vouchers, allLines]);

  function applyTemplate(id: string) {
    setTemplateId(id);
    setPaidAmount("");
    setQuickReady(false);
    const choice = postingChoices.find((t) => t.id === id);
    const tl = choice?.lines ?? [];
    const vat = defaultQuickVat(tl);
    setReverseCharge(vat === "reverse");
    setQuickVat(vat);
    if (!tl.length) return;
    setLines(
      tl.map((l) => ({ account_number: l.account_number, debit: "", credit: "" })),
    );
    if (choice) setDescription(choice.name);
  }

  /** A bank row opens the ordinary form prefilled, so unusual postings follow the same save path. */
  function openBankRowInForm(prefill: BankPrefill) {
    setTemplateId("");
    setPaidAmount("");
    setQuickReady(false);
    setQuickVat("none");
    setFile(null);
    setDate(prefill.date);
    setDescription(prefill.description);
    setLines(prefill.lines);
    setReverseCharge(prefill.lines.some((l) => l.account_number === "2615"));
    setVoucherType("lopande");
    setTab("new");
  }

  /** Moms- och bokslutsverifikat öppnas ifyllda i det vanliga formuläret och sparas först efter granskning. */
  function openClosingInForm(prefill: ClosingPrefill) {
    const missing = prefill.lines.find((l) => !accounts.some((a) => a.account_number === l.account_number));
    if (missing) return toast.error(`Konto ${missing.account_number} saknas i kontoplanen`);
    if (!prefill.lines.length) return toast.error("Det finns inget att bokföra");
    setTemplateId("");
    setPaidAmount("");
    setQuickReady(false);
    setQuickVat("none");
    setFile(null);
    setReverseCharge(false);
    setDate(prefill.date);
    setDescription(prefill.description);
    setLines(prefill.lines);
    setVoucherType(prefill.type);
    setTab("new");
  }

  function openVatSettlement() {
    if (!vat.settlement.length) return toast.info("Periodens moms är redan omförd eller saknar momsbelopp");
    const lastDay = (y: number, m: number) => `${y}-${String(m).padStart(2, "0")}-${String(new Date(y, m, 0).getDate()).padStart(2, "0")}`;
    const date = vatPeriodType === "month"
      ? lastDay(Number(vatMonth.slice(0, 4)), Number(vatMonth.slice(5, 7)))
      : vatPeriodType === "quarter"
        ? lastDay(Number(vatQuarter.slice(0, 4)), Number(vatQuarter.slice(6)) * 3)
        : `${vatYear}-12-31`;
    openClosingInForm({ date, description: `Momsredovisning ${vat.label.toLowerCase()}`, type: "moms", lines: vat.settlement });
  }

  const selectedTemplateLines = postingChoices.find((t) => t.id === templateId)?.lines ?? [];
  const supportsQuickPosting = quickAccounts(selectedTemplateLines) !== null;

  function fillQuickPosting() {
    try {
      const result = buildQuickPosting(paidAmount, selectedTemplateLines, quickVat);
      if (result.some((l) => !accounts.some((a) => a.account_number === l.account_number))) {
        return toast.error("Ett konto saknas i kontoplanen. Lägg till kontot innan förslaget används.");
      }
      setLines(result);
      setReverseCharge(quickVat === "reverse");
      setQuickReady(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Kunde inte räkna ut bokföringsförslaget");
    }
  }

  const draftDebit = lines.reduce((s, l) => s + (parseFloat(l.debit.replace(",", ".")) || 0), 0);
  const draftCredit = lines.reduce((s, l) => s + (parseFloat(l.credit.replace(",", ".")) || 0), 0);
  const draftBalanced = Math.abs(draftDebit - draftCredit) < 0.005 && draftDebit > 0;

  const num = (v: string) => parseFloat(v.replace(",", ".")) || 0;
  const fmt = (n: number) => (n ? n.toFixed(2) : "");

  const REVERSE_COST_ACCOUNTS = ["6540", "5910"];

  /** Omvänd skattskyldighet: befintliga rader rörs aldrig.
   *  25% av debet på kostnadskontot läggs som debet 2614 och kredit 2615. */
  const isCostAccount = (acc: string) =>
    REVERSE_COST_ACCOUNTS.includes(acc) || /^[5-7]\d{3}$/.test(acc);

  function applyReverseCharge(prev: DraftLine[], on: boolean, onFail: () => void): DraftLine[] {
    const rows = prev
      .filter((l) => !["2614", "2615"].includes(l.account_number))
      .map((l) => ({ ...l }));

    if (!on) return rows;

    const base = rows
      .filter((l) => isCostAccount(l.account_number))
      .reduce((s, l) => s + num(l.debit), 0);
    if (!base) {
      toast.error("Fyll i debetbelopp på kostnadskonto (t.ex. 6540 eller 5910) först");
      onFail();
      return prev;
    }
    const vat = Math.round(base * 0.25 * 100) / 100;
    rows.push({ account_number: "2614", debit: fmt(vat), credit: "" });
    rows.push({ account_number: "2615", debit: "", credit: fmt(vat) });
    return rows;
  }




  function toggleReverseCharge(on: boolean) {
    setReverseCharge(on);
    setLines((prev) => applyReverseCharge(prev, on, () => setReverseCharge(false)));
  }



  async function saveVoucher() {
    if (paidAmount && !quickReady) return toast.error("Uppdatera bokföringsförslaget innan du sparar");
    if (!description.trim()) return toast.error("Ange beskrivning");
    const rows = lines
      .map((l) => ({
        account_number: l.account_number,
        debit: parseFloat(l.debit.replace(",", ".")) || 0,
        credit: parseFloat(l.credit.replace(",", ".")) || 0,
      }))
      .filter((l) => l.account_number);
    if (rows.length < 2) return toast.error("Minst två konteringsrader krävs");
    if (!draftBalanced) return toast.error("Debet och kredit måste vara lika");

    setSaving(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) throw new Error("Ingen inloggad användare");

      // The database assigns the number on save, so the file name cannot carry it.
      let attachmentPath: string | null = null;
      if (file) {
        const ext = file.name.split(".").pop()?.toLowerCase() || "png";
        attachmentPath = `voucher-${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("bookkeeping-attachments")
          .upload(attachmentPath, file, { upsert: false });
        if (upErr) throw upErr;
      }

      const { data: voucher, error: vErr } = await supabase
        .from("bookkeeping_vouchers")
        .insert({
          voucher_date: date,
          description: description.trim(),
          attachment_path: attachmentPath,
          created_by: userId,
          voucher_type: voucherType,
        })
        .select("id, voucher_number")
        .single();
      if (vErr) throw vErr;

      const { error: lErr } = await supabase
        .from("bookkeeping_voucher_lines")
        .insert(rows.map((r) => ({ ...r, voucher_id: voucher.id })));
      if (lErr) {
        // Never leave a numbered voucher without its lines.
        await supabase.from("bookkeeping_vouchers").delete().eq("id", voucher.id);
        throw lErr;
      }

      toast.success(`Verifikat V${voucher.voucher_number} sparat`);
      setDescription("");
      setTemplateId("");
      setPaidAmount("");
      setQuickReady(false);
      setQuickVat("none");
      setFile(null);
      setReverseCharge(false);
      setVoucherType("lopande");
      setLines([
        { account_number: "", debit: "", credit: "" },
        { account_number: "", debit: "", credit: "" },
      ]);
      qc.invalidateQueries({ queryKey: ["bk-vouchers"] });
      qc.invalidateQueries({ queryKey: ["bk-voucher-lines"] });
    } catch (e) {
      toast.error((e as Error).message || "Kunde inte spara verifikatet");
    } finally {
      setSaving(false);
    }
  }

  const editDebit = editLines.reduce((s, l) => s + (parseFloat(l.debit.replace(",", ".")) || 0), 0);
  const editCredit = editLines.reduce((s, l) => s + (parseFloat(l.credit.replace(",", ".")) || 0), 0);
  const editBalanced = Math.abs(editDebit - editCredit) < 0.005 && editDebit > 0;

  /** Samma logik som för nya verifikat, men applicerad på redigeringsraderna. */
  function toggleEditReverseCharge(on: boolean) {
    setEditReverseCharge(on);
    setEditLines((prev) => applyReverseCharge(prev, on, () => setEditReverseCharge(false)));
  }


  function startEdit(v: Voucher) {
    const vl = linesByVoucher.get(v.id) ?? [];
    setEditVoucher(v);
    setEditDate(v.voucher_date);
    setEditDescription(v.description);
    setEditType(VOUCHER_TYPES.find((t) => t.value === v.voucher_type)?.value ?? "lopande");
    setEditFile(null);
    setEditReverseCharge(vl.some((l) => ["2614", "2615"].includes(l.account_number)));
    setEditLines(
      vl.map((l) => ({
        account_number: l.account_number,
        debit: Number(l.debit) ? String(Number(l.debit)) : "",
        credit: Number(l.credit) ? String(Number(l.credit)) : "",
      })),
    );
  }


  async function saveVoucherEdit() {
    if (!editVoucher) return;
    if (!editDescription.trim()) return toast.error("Ange beskrivning");
    const rows = editLines
      .map((l) => ({
        account_number: l.account_number,
        debit: parseFloat(l.debit.replace(",", ".")) || 0,
        credit: parseFloat(l.credit.replace(",", ".")) || 0,
      }))
      .filter((l) => l.account_number);
    if (rows.length < 2) return toast.error("Minst två konteringsrader krävs");
    if (!editBalanced) return toast.error("Debet och kredit måste vara lika");

    setSavingEdit(true);
    try {
      let attachmentPath = editVoucher.attachment_path;
      if (editFile) {
        const ext = editFile.name.split(".").pop()?.toLowerCase() || "png";
        attachmentPath = `voucher-${editVoucher.voucher_number}-${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("bookkeeping-attachments")
          .upload(attachmentPath, editFile, { upsert: false });
        if (upErr) throw upErr;
      }

      const { error: vErr } = await supabase
        .from("bookkeeping_vouchers")
        .update({
          voucher_date: editDate,
          description: editDescription.trim(),
          attachment_path: attachmentPath,
          voucher_type: editType,
        })
        .eq("id", editVoucher.id);
      if (vErr) throw vErr;

      const { error: delErr } = await supabase
        .from("bookkeeping_voucher_lines")
        .delete()
        .eq("voucher_id", editVoucher.id);
      if (delErr) throw delErr;

      const { error: insErr } = await supabase
        .from("bookkeeping_voucher_lines")
        .insert(rows.map((r) => ({ ...r, voucher_id: editVoucher.id })));
      if (insErr) throw insErr;

      toast.success(`Verifikat V${editVoucher.voucher_number} uppdaterat`);
      setEditVoucher(null);
      qc.invalidateQueries({ queryKey: ["bk-vouchers"] });
      qc.invalidateQueries({ queryKey: ["bk-voucher-lines"] });
    } catch (e) {
      toast.error((e as Error).message || "Kunde inte spara ändringarna");
    } finally {
      setSavingEdit(false);
    }
  }



  async function openAttachment(path: string) {
    setAttachmentLoading(path);
    try {
      const { data, error } = await supabase.storage
        .from("bookkeeping-attachments")
        .createSignedUrl(path, 3600);
      if (error || !data?.signedUrl) throw error ?? new Error("Ingen länk");
      setAttachment({
        url: data.signedUrl,
        name: path,
        isPdf: path.toLowerCase().endsWith(".pdf"),
      });
    } catch (e) {
      toast.error((e as Error).message || "Kunde inte öppna underlaget");
    } finally {
      setAttachmentLoading(null);
    }
  }


  function journalData() {
    return {
      label: monthLabel(monthKey),
      periodStart: `${monthKey}-01`,
      periodEnd: new Date(Number(monthKey.slice(0, 4)), Number(monthKey.slice(5, 7)), 0)
        .toISOString()
        .slice(0, 10),
      vouchers: monthVouchers.map((v) => ({
        voucher_number: v.voucher_number,
        voucher_date: v.voucher_date,
        description: v.description,
        lines: (linesByVoucher.get(v.id) ?? []).map((l) => ({
          account_number: l.account_number,
          account_name: accountName(l.account_number),
          debit: Number(l.debit || 0),
          credit: Number(l.credit || 0),
        })),
      })),
    };
  }

  async function exportPdf() {
    setExporting(true);
    try {
      const [{ pdf }, { MonthlyJournalPDF }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("./MonthlyJournalPDF"),
      ]);
      const blob = await pdf(<MonthlyJournalPDF journal={journalData()} />).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `verifikationsjournal-${monthKey}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("PDF exporterad");
    } catch (e) {
      toast.error((e as Error).message || "Kunde inte skapa PDF");
    } finally {
      setExporting(false);
    }
  }

  function exportCsv() {
    const j = journalData();
    const rows: string[][] = [
      [`Verifikationsjournal ${j.label}`],
      [`Period ${j.periodStart} – ${j.periodEnd}`],
      [],
      ["Verifikat", "Datum", "Beskrivning", "Konto", "Benämning", "Debet", "Kredit"],
    ];
    for (const v of j.vouchers) {
      for (const l of v.lines) {
        rows.push([
          `V${v.voucher_number}`,
          v.voucher_date,
          v.description,
          l.account_number,
          l.account_name,
          l.debit.toFixed(2),
          l.credit.toFixed(2),
        ]);
      }
    }
    const csv = rows.map((r) => r.join(";")).join("\n");
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `verifikationsjournal-${monthKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV exporterad");
  }

  const loading = accountsQ.isLoading || vouchersQ.isLoading || linesQ.isLoading;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Verifikat</CardDescription>
            <CardTitle className="text-2xl">{vouchers.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Summa debet</CardDescription>
            <CardTitle className="text-2xl">{money(totalDebit)} kr</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Balans</CardDescription>
            <CardTitle className="text-2xl">
              {inBalance ? (
                <span className="text-green-600">Balanserar</span>
              ) : (
                <span className="text-destructive">Diff {money(totalDebit - totalCredit)} kr</span>
              )}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Konto avstämt</CardDescription>
            <CardTitle className="text-2xl">
              {accountsReconciled ? (
                <span className="text-green-600">Avstämt</span>
              ) : (
                <span className="text-destructive">Ej avstämt</span>
              )}
            </CardTitle>
            <CardDescription className="text-xs">
              {reconQ.data?.reconciled_at
                ? `Senast markerat ${new Date(reconQ.data.reconciled_at).toLocaleDateString("sv-SE")}`
                : "Fyll i banksaldon under Bankavstämning"}
            </CardDescription>
          </CardHeader>
        </Card>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <TabsList className="flex-wrap h-auto max-w-full">
          <TabsTrigger value="vouchers" className="gap-1.5"><Receipt className="h-4 w-4" />Verifikat</TabsTrigger>
          <TabsTrigger value="new" className="gap-1.5"><Plus className="h-4 w-4" />Nytt verifikat</TabsTrigger>
          <TabsTrigger value="report" className="gap-1.5"><PieChart className="h-4 w-4" />Resultat &amp; balans</TabsTrigger>
          <TabsTrigger value="vat" className="gap-1.5"><FileSpreadsheet className="h-4 w-4" />Momsrapport</TabsTrigger>
          <TabsTrigger value="closing" className="gap-1.5"><ScrollText className="h-4 w-4" />Årsbokslut</TabsTrigger>
          <TabsTrigger value="bank" className="gap-1.5"><Landmark className="h-4 w-4" />Bankavstämning</TabsTrigger>
          <TabsTrigger value="revenue" className="gap-1.5"><Coins className="h-4 w-4" />Intäktsjournaler</TabsTrigger>
          <TabsTrigger value="bokio" className="gap-1.5"><Handshake className="h-4 w-4" />Bokio fakturering</TabsTrigger>
          <TabsTrigger value="balance" className="gap-1.5"><Scale className="h-4 w-4" />Balanskontroll</TabsTrigger>



          <TabsTrigger value="ledger" className="gap-1.5"><BookOpen className="h-4 w-4" />Huvudbok</TabsTrigger>
          <TabsTrigger value="journal" className="gap-1.5"><FileDown className="h-4 w-4" />Journal</TabsTrigger>
        </TabsList>

        <TabsContent value="revenue">
          <RevenueJournals />
        </TabsContent>

        <TabsContent value="bokio">
          <BokioBilling />
        </TabsContent>

        <TabsContent value="closing">
          <AnnualClosing vouchers={vouchers} lines={allLines} yearOptions={yearOptions} onPrefill={openClosingInForm} />
        </TabsContent>

        {/* Verifikat */}
        <TabsContent value="vouchers">
          <Card>
            <CardHeader>
              <CardTitle>Verifikat</CardTitle>
              <CardDescription>Klicka på ett verifikat för att se konteringen.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-2 sm:grid-cols-[minmax(0,24rem)_150px_220px]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    className="pl-9"
                    placeholder="Sök nummer, datum eller text…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <Select value={voucherYear} onValueChange={setVoucherYear}>
                  <SelectTrigger aria-label="Verifikatens år"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="all">Alla år</SelectItem>{yearOptions.map((y) => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
                </Select>
                <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as typeof typeFilter)}>
                  <SelectTrigger aria-label="Typ av verifikat"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alla verifikat</SelectItem>
                    {VOUCHER_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              {loading ? (
                <div className="py-8 flex justify-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
              ) : !filteredVouchers.length ? (
                <p className="py-6 text-center text-muted-foreground">Inga verifikat hittades</p>
              ) : (
                <div className="space-y-2">
                  {filteredVouchers.map((v) => {
                    const vl = linesByVoucher.get(v.id) ?? [];
                    const d = vl.reduce((s, l) => s + Number(l.debit || 0), 0);
                    const isOpen = openVoucher === v.id;
                    return (
                      <div key={v.id} className="rounded-lg border border-border">
                        <button
                          type="button"
                          onClick={() => setOpenVoucher(isOpen ? null : v.id)}
                          className="w-full text-left px-3 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 hover:bg-muted/50"
                        >
                          <span className="font-mono text-sm font-semibold">V{v.voucher_number}</span>
                          <span className="text-sm text-muted-foreground">{v.voucher_date}</span>
                          <span className="text-sm font-medium break-words">{v.description}</span>
                          {v.voucher_type && v.voucher_type !== "lopande" && <Badge variant="secondary">{voucherTypeLabel(v.voucher_type)}</Badge>}
                          <span className="ml-auto text-sm font-semibold">{money(d)} kr</span>
                          {v.attachment_path && <Paperclip className="h-4 w-4 text-muted-foreground" />}
                        </button>
                        {isOpen && (
                          <div className="border-t border-border px-3 py-3 space-y-2">
                            <div className="overflow-x-auto">
                              <table className="w-full text-sm">
                                <thead className="text-muted-foreground">
                                  <tr>
                                    <th className="text-left font-medium py-1">Konto</th>
                                    <th className="text-left font-medium py-1">Benämning</th>
                                    <th className="text-right font-medium py-1">Debet</th>
                                    <th className="text-right font-medium py-1">Kredit</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {vl.map((l) => (
                                    <tr key={l.id} className="border-t border-border/60">
                                      <td className="py-1 font-mono">{l.account_number}</td>
                                      <td className="py-1">{accountName(l.account_number)}</td>
                                      <td className="py-1 text-right">{Number(l.debit) ? money(Number(l.debit)) : "–"}</td>
                                      <td className="py-1 text-right">{Number(l.credit) ? money(Number(l.credit)) : "–"}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {v.attachment_path && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={attachmentLoading === v.attachment_path}
                                  onClick={() => openAttachment(v.attachment_path!)}
                                >
                                  {attachmentLoading === v.attachment_path ? (
                                    <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                                  ) : (
                                    <Paperclip className="h-4 w-4 mr-1.5" />
                                  )}
                                  Visa underlag
                                </Button>
                              )}
                              <Button variant="secondary" size="sm" onClick={() => startEdit(v)}>
                                <Pencil className="h-4 w-4 mr-1.5" />
                                Redigera
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Nytt verifikat */}
        <TabsContent value="new">
          <Card>
            <CardHeader>
              <CardTitle>Registrera verifikat</CardTitle>
              <CardDescription>
                Numret tilldelas i datumets årsserie när verifikatet sparas. Näst på tur i {date.slice(0, 4)}: V{Math.max(0, ...vouchers.filter((v) => v.voucher_date.startsWith(date.slice(0, 4))).map((v) => v.voucher_number)) + 1}. Debet och kredit måste vara lika.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="bk-date">{supportsQuickPosting ? "Betalningsdatum" : "Datum"}</Label>
                  <Input id="bk-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="bk-desc">Beskrivning</Label>
                  <Input
                    id="bk-desc"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="T.ex. Lovable månadsavgift"
                  />
                </div>
              </div>

              <div className="space-y-1.5 sm:max-w-xs">
                <Label>Typ av verifikat</Label>
                <Select value={voucherType} onValueChange={(v) => setVoucherType(v as VoucherType)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {VOUCHER_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Konteringsmall (valfritt)</Label>
                <Select value={templateId} onValueChange={applyTemplate}>
                  <SelectTrigger><SelectValue placeholder="Välj mall…" /></SelectTrigger>
                  <SelectContent>
                    {postingChoices.map((t) => (
                      <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {supportsQuickPosting && (
                <div className="space-y-3 border-y py-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="bk-paid">Belopp draget från kontot (kr)</Label>
                      <Input id="bk-paid" inputMode="decimal" placeholder="0,00" value={paidAmount}
                        onChange={(e) => { setPaidAmount(e.target.value); setQuickReady(false); }} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="bk-vat">Moms enligt underlaget</Label>
                      <Select value={quickVat} onValueChange={(value) => { setQuickVat(value as QuickVat); setQuickReady(false); }}>
                        <SelectTrigger id="bk-vat"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Ingen moms</SelectItem>
                          <SelectItem value="25">25 % – ingår i beloppet</SelectItem>
                          <SelectItem value="12">12 % – ingår i beloppet</SelectItem>
                          <SelectItem value="6">6 % – ingår i beloppet</SelectItem>
                          <SelectItem value="reverse">Omvänd moms 25 %</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">Kontrollera moms mot kvittot. Ange datumet för betalningen; det läses inte från bilagan.</p>
                  <Button type="button" variant="secondary" onClick={fillQuickPosting} disabled={!paidAmount}>
                    <RefreshCw className="mr-2 h-4 w-4" />{quickReady ? "Räkna om förslag" : "Fyll i bokföringsförslag"}
                  </Button>
                </div>
              )}

              <div className="space-y-2">
                <Label>Konteringsrader</Label>
                {lines.map((l, i) => (
                  <div key={i} className="grid gap-2 sm:grid-cols-[1fr_120px_120px_auto_40px] items-center">
                    <Select
                      value={l.account_number}
                      onValueChange={(val) =>
                        setLines((p) => p.map((x, j) => (j === i ? { ...x, account_number: val } : x)))
                      }
                    >
                      <SelectTrigger><SelectValue placeholder="Konto" /></SelectTrigger>
                      <SelectContent>
                        {accounts.map((a) => (
                          <SelectItem key={a.id} value={a.account_number}>
                            {a.account_number} – {a.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      inputMode="decimal"
                      placeholder="Debet"
                      value={l.debit}
                      onChange={(e) => setLines((p) => p.map((x, j) => (j === i ? { ...x, debit: e.target.value } : x)))}
                    />
                    <Input
                      inputMode="decimal"
                      placeholder="Kredit"
                      value={l.credit}
                      onChange={(e) => setLines((p) => p.map((x, j) => (j === i ? { ...x, credit: e.target.value } : x)))}
                    />
                    <label className="flex items-center gap-1.5 text-xs text-muted-foreground whitespace-nowrap">
                      <Checkbox
                        checked={!!l.credit && !l.debit}
                        aria-label="Byt mellan debet och kredit"
                        onCheckedChange={() =>
                          setLines((p) => p.map((x, j) => (j === i ? { ...x, debit: x.credit, credit: x.debit } : x)))
                        }
                      />
                      Kredit
                    </label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Ta bort rad"
                      onClick={() => setLines((p) => p.filter((_, j) => j !== i))}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setLines((p) => [...p, { account_number: "", debit: "", credit: "" }])}
                >
                  <Plus className="h-4 w-4 mr-1.5" />Lägg till rad
                </Button>
              </div>

              {!paidAmount && <div className="flex items-start gap-2 rounded-md border p-3">
                <Checkbox
                  id="bk-reverse"
                  checked={reverseCharge}
                  onCheckedChange={(c: boolean | "indeterminate") => toggleReverseCharge(c === true)}
                />
                <div className="space-y-0.5">
                  <Label htmlFor="bk-reverse" className="cursor-pointer">Omvänd skattskyldighet</Label>
                  <p className="text-xs text-muted-foreground">
                    Kostnadskonto (debet) och 1931 (kredit) behålls oförändrade. 25% av underlaget debiteras 2614 och krediteras 2615.
                  </p>
                </div>
              </div>}


              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span>Debet: <strong>{money(draftDebit)}</strong> kr</span>
                <span>Kredit: <strong>{money(draftCredit)}</strong> kr</span>
                {draftDebit + draftCredit > 0 && (
                  <Badge variant={draftBalanced ? "default" : "destructive"}>
                    {draftBalanced ? "Balanserar" : "Balanserar inte"}
                  </Badge>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bk-file">Underlag (kvitto/faktura, valfritt)</Label>
                <Input
                  id="bk-file"
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </div>

              <Button onClick={saveVoucher} disabled={saving || (!!paidAmount && !quickReady)}>
                {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                Spara verifikat
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Bankavstämning */}
        <TabsContent value="bank">
          <BankImport
            vouchers={vouchers}
            lines={allLines}
            accountNumbers={accounts.map((a) => a.account_number)}
            outgoingChoices={postingChoices}
            onOpenInForm={openBankRowInForm}
          />
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between gap-2 text-base">
                  Stripe-konto
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => stripeQ.refetch()}
                    disabled={stripeQ.isFetching}
                  >
                    {stripeQ.isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                  </Button>
                </CardTitle>
                <CardDescription>Hämtas direkt från Stripe (kostnadsfritt). Avgifter för {reportYear}.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {stripeQ.isLoading && <p className="text-muted-foreground">Hämtar saldo…</p>}
                {stripeQ.data && !stripeQ.data.ok && (
                  <p className="text-destructive">{stripeQ.data.error}</p>
                )}
                {stripeData && (
                  <>
                    <Row label="Tillgängligt saldo" value={`${money(stripeData.available)} ${stripeData.currency}`} />
                    <Row label="På väg in (pending)" value={`${money(stripeData.pending)} ${stripeData.currency}`} />
                    <Row label="Totalt på Stripe" value={`${money(stripeData.available + stripeData.pending)} ${stripeData.currency}`} strong />
                    <div className="pt-2 border-t border-border/60" />
                    <Row label={`Stripeavgifter ${reportYear}`} value={`${money(stripeData.fees)} kr`} />
                    <Row label="Bokfört på 6571 Banktjänster Stripe" value={`${money(bookedStripeFees)} kr`} />
                    <Row
                      label="Diff avgifter"
                      value={`${money(stripeData.fees - bookedStripeFees)} kr`}
                      tone={Math.abs(stripeData.fees - bookedStripeFees) < 0.5 ? "ok" : "warn"}
                    />
                    <div className="pt-2 border-t border-border/60" />
                    <Row label="Bokfört på 1941 Bankkonto Stripe" value={`${money(bookedStripe)} kr`} />
                    <Row
                      label="Diff mot bokföring"
                      value={stripeDiff === null ? "–" : `${money(stripeDiff)} kr`}
                      tone={stripeDiff !== null && Math.abs(stripeDiff) < 0.5 ? "ok" : "warn"}
                      strong
                    />
                    <p className="text-xs text-muted-foreground pt-1">
                      {stripeData.transactions} transaktioner {reportYear} · brutto {money(stripeData.gross)} kr · netto {money(stripeData.net)} kr
                    </p>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Lunar-konto</CardTitle>
                <CardDescription>Fyll i saldot du ser i Lunar-appen för att stämma av mot bokföringen.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="space-y-1.5">
                  <Label htmlFor="lunar-balance">Saldo på Lunar-konto (kr)</Label>
                  <Input
                    id="lunar-balance"
                    inputMode="decimal"
                    placeholder="0,00"
                    value={lunarInput}
                    onChange={(e) => setLunarInput(e.target.value)}
                  />
                  {reconQ.data?.lunar_updated_at && (
                    <p className="text-xs text-muted-foreground">
                      Senast uppdaterat {new Date(reconQ.data.lunar_updated_at).toLocaleString("sv-SE")}
                    </p>
                  )}
                </div>
                <Row label="Bokfört på 1931 Bankkonto Lunar" value={`${money(bookedLunar)} kr`} />
                <Row
                  label="Diff mot bokföring"
                  value={lunarDiff === null ? "–" : `${money(lunarDiff)} kr`}
                  tone={lunarDiff !== null && Math.abs(lunarDiff) < 0.5 ? "ok" : "warn"}
                  strong
                />
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button onClick={() => saveLunar(false)} disabled={savingRecon}>
                    {savingRecon && <Loader2 className="h-4 w-4 animate-spin mr-1.5" />}Spara saldo
                  </Button>
                  <Button variant="outline" onClick={() => saveLunar(true)} disabled={savingRecon}>
                    Markera konto avstämt
                  </Button>
                </div>
                <div className="pt-2 border-t border-border/60">
                  <Badge variant={accountsReconciled ? "default" : "destructive"}>
                    {accountsReconciled ? "Konto avstämt" : "Konto ej avstämt"}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="mt-4">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Totalt på Lunar + Stripe per månad</CardTitle>
              <CardDescription>
                Saldon sparas varje gång du trycker "Markera konto avstämt" (senaste avstämningen per månad gäller).
              </CardDescription>
            </CardHeader>
            <CardContent>
              {(reconQ.data?.history ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">Ingen historik ännu – markera kontot som avstämt för att spara månadens saldo.</p>
              ) : (
                <>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={(reconQ.data?.history ?? []).map((h) => ({ month: h.month, Lunar: h.lunar, Stripe: h.stripe ?? 0 }))}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                        <XAxis dataKey="month" fontSize={12} />
                        <YAxis fontSize={12} tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`} />
                        <Tooltip formatter={(v) => `${money(Number(v))} kr`} />
                        <Legend />
                        <Bar dataKey="Lunar" stackId="a" fill="var(--primary)" />
                        <Bar dataKey="Stripe" stackId="a" fill="var(--brand-accent)" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <table className="w-full text-sm mt-3">
                    <thead className="text-muted-foreground">
                      <tr><th className="text-left font-medium py-1">Månad</th><th className="text-right font-medium">Lunar</th><th className="text-right font-medium">Stripe</th><th className="text-right font-medium">Totalt</th></tr>
                    </thead>
                    <tbody>
                      {[...(reconQ.data?.history ?? [])].reverse().map((h) => (
                        <tr key={h.month} className="border-t border-border/60">
                          <td className="py-1">{h.month}</td>
                          <td className="text-right">{money(h.lunar)} kr</td>
                          <td className="text-right">{h.stripe === null ? "–" : `${money(h.stripe)} kr`}</td>
                          <td className="text-right font-medium">{money(h.lunar + (h.stripe ?? 0))} kr</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Balanskontroll */}

        <TabsContent value="balance">
          <Card>
            <CardHeader>
              <CardTitle>Balanskontroll</CardTitle>
              <CardDescription>Saldo per konto samt kontroll att debet = kredit.</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-muted-foreground">
                  <tr>
                    <th className="text-left font-medium py-1.5">Konto</th>
                    <th className="text-left font-medium py-1.5">Benämning</th>
                    <th className="text-left font-medium py-1.5">Typ</th>
                    <th className="text-right font-medium py-1.5">Debet</th>
                    <th className="text-right font-medium py-1.5">Kredit</th>
                    <th className="text-right font-medium py-1.5">Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  {balances.map((b) => (
                    <tr key={b.account_number} className="border-t border-border/60">
                      <td className="py-1.5 font-mono">{b.account_number}</td>
                      <td className="py-1.5">{b.name}</td>
                      <td className="py-1.5 text-muted-foreground">{TYPE_LABEL[b.type] ?? b.type}</td>
                      <td className="py-1.5 text-right">{money(b.debit)}</td>
                      <td className="py-1.5 text-right">{money(b.credit)}</td>
                      <td className="py-1.5 text-right font-medium">{money(b.saldo)}</td>
                    </tr>
                  ))}
                  <tr className="border-t-2 border-foreground font-semibold">
                    <td className="py-2" colSpan={3}>Totalt</td>
                    <td className="py-2 text-right">{money(totalDebit)}</td>
                    <td className="py-2 text-right">{money(totalCredit)}</td>
                    <td className="py-2 text-right">{money(totalDebit - totalCredit)}</td>
                  </tr>
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Resultat & balansräkning */}
        {/* Momsrapport */}
        <TabsContent value="vat">
          <Card>
            <CardHeader>
              <CardTitle>Momsrapport</CardTitle>
              <CardDescription>
                Automatiskt uträknade belopp per ruta i Skatteverkets momsdeklaration, baserat på bokförda verifikat.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-wrap gap-3">
                <div className="space-y-1.5 w-[150px]">
                  <Label>Period</Label>
                  <Select value={vatPeriodType} onValueChange={(v) => setVatPeriodType(v as typeof vatPeriodType)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="month">Månad</SelectItem>
                      <SelectItem value="quarter">Kvartal</SelectItem>
                      <SelectItem value="year">Helår</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5 w-[170px]">
                  <Label>Redovisningsperiod</Label>
                  {vatPeriodType === "month" ? (
                    <Select value={vatMonth} onValueChange={setVatMonth}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {monthOptions.map((m) => (
                          <SelectItem key={m} value={m}>
                            {MONTHS_SV[Number(m.slice(5, 7)) - 1]} {m.slice(0, 4)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : vatPeriodType === "quarter" ? (
                    <Select value={vatQuarter} onValueChange={setVatQuarter}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {quarterOptions.map((q) => (
                          <SelectItem key={q} value={q}>{q.replace("-Q", " · Kvartal ")}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Select value={vatYear} onValueChange={setVatYear}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {yearOptions.map((y) => (
                          <SelectItem key={y} value={y}>{y}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-border overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="text-left p-2 w-16">Ruta</th>
                      <th className="text-left p-2">Beskrivning</th>
                      <th className="text-right p-2 w-32">Belopp (kr)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vat.rows.map((r) => (
                      <tr key={r.box} className="border-t border-border/60">
                        <td className="p-2 font-mono font-medium">{r.box}</td>
                        <td className="p-2">{r.label}</td>
                        <td className="p-2 text-right tabular-nums">
                          {Math.round(r.amount).toLocaleString("sv-SE")}
                        </td>
                      </tr>
                    ))}
                    <tr className="border-t-2 border-foreground bg-muted/30 font-semibold">
                      <td className="p-2 font-mono">49</td>
                      <td className="p-2">
                        Moms att betala eller få tillbaka
                        <span className="ml-1 font-normal text-muted-foreground">
                          ({vat.box49 >= 0 ? "att betala" : "att få tillbaka"})
                        </span>
                      </td>
                      <td className={`p-2 text-right tabular-nums ${vat.box49 >= 0 ? "" : "text-green-600"}`}>
                        {Math.round(vat.box49).toLocaleString("sv-SE")}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="outline" size="sm" onClick={openVatSettlement} disabled={!vat.settlement.length}>
                  <Plus className="h-4 w-4 mr-1.5" />Skapa momsredovisningsverifikat
                </Button>
                <span className="text-xs text-muted-foreground">
                  {vat.settlement.length
                    ? "Periodens momskonton förs om till 2650. Du granskar och sparar verifikatet själv."
                    : "Periodens moms är omförd till 2650 eller saknar momsbelopp."}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Period: {vat.label}. Belopp avrundas till hela kronor enligt Skatteverkets e-tjänst.
                Ruta 20 och 21 beräknas som underlag (moms ÷ 0,25) från konto 2613 (EU) och 2614 (utanför EU).
              </p>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">Momskonton i perioden</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="text-muted-foreground">
                        <tr>
                          <th className="text-left py-1 w-16">Konto</th>
                          <th className="text-left py-1">Namn</th>
                          <th className="text-right py-1">Belopp</th>
                          <th className="text-right py-1 w-32">Ruta</th>
                        </tr>
                      </thead>
                      <tbody>
                        {vat.detail.map((r) => (
                          <tr key={r.account_number} className="border-t border-border/60">
                            <td className="py-1 font-mono">{r.account_number}</td>
                            <td className="py-1">{r.name || "—"}</td>
                            <td className="py-1 text-right tabular-nums">{money(r.amount)}</td>
                            <td className="py-1 text-right text-muted-foreground">{r.box}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">Försäljning i ruta 05</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <tbody>
                        {vat.salesRows.length === 0 && (
                          <tr><td className="py-2 text-muted-foreground">Ingen försäljning i perioden.</td></tr>
                        )}
                        {vat.salesRows.map((r) => (
                          <tr key={r.account_number} className="border-t border-border/60">
                            <td className="py-1 font-mono w-16">{r.account_number}</td>
                            <td className="py-1">{r.name || "—"}</td>
                            <td className="py-1 text-right tabular-nums">{money(r.amount)}</td>
                          </tr>
                        ))}
                        <tr className="border-t border-border font-medium">
                          <td className="py-1.5" colSpan={2}>Summa ruta 05</td>
                          <td className="py-1.5 text-right tabular-nums">
                            {money(vat.salesRows.reduce((s, r) => s + r.amount, 0))}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="report">
          <Card>
            <CardHeader>
              <CardTitle>Resultat- och balansräkning</CardTitle>
              <CardDescription>Sammanställning per räkenskapsår utifrån bokförda verifikat.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-1.5 max-w-[200px]">
                <Label>Räkenskapsår</Label>
                <Select value={reportYear} onValueChange={setReportYear}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {yearOptions.map((y) => (
                      <SelectItem key={y} value={y}>{y}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-border p-3">
                  <p className="text-xs text-muted-foreground">Intäkter</p>
                  <p className="text-lg font-semibold">{money(report.revenueTotal)} kr</p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-xs text-muted-foreground">Kostnader</p>
                  <p className="text-lg font-semibold">{money(report.expenseTotal)} kr</p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-xs text-muted-foreground">Resultat</p>
                  <p className={`text-lg font-semibold ${report.result < 0 ? "text-destructive" : "text-green-600"}`}>
                    {money(report.result)} kr
                  </p>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                {/* Resultaträkning */}
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">Resultaträkning {reportYear}</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <tbody>
                        <tr><td className="pt-2 pb-1 font-medium text-muted-foreground" colSpan={3}>Intäkter</td></tr>
                        {report.revenue.map((r) => (
                          <tr key={r.account_number} className="border-t border-border/60">
                            <td className="py-1 font-mono w-16">{r.account_number}</td>
                            <td className="py-1">{r.name}</td>
                            <td className="py-1 text-right">{money(r.amount)}</td>
                          </tr>
                        ))}
                        <tr className="border-t border-border font-medium">
                          <td className="py-1.5" colSpan={2}>Summa intäkter</td>
                          <td className="py-1.5 text-right">{money(report.revenueTotal)}</td>
                        </tr>
                        <tr><td className="pt-4 pb-1 font-medium text-muted-foreground" colSpan={3}>Kostnader</td></tr>
                        {report.expense.map((r) => (
                          <tr key={r.account_number} className="border-t border-border/60">
                            <td className="py-1 font-mono w-16">{r.account_number}</td>
                            <td className="py-1">{r.name}</td>
                            <td className="py-1 text-right">{money(r.amount)}</td>
                          </tr>
                        ))}
                        <tr className="border-t border-border font-medium">
                          <td className="py-1.5" colSpan={2}>Summa kostnader</td>
                          <td className="py-1.5 text-right">{money(report.expenseTotal)}</td>
                        </tr>
                        <tr className="border-t-2 border-foreground font-semibold">
                          <td className="py-2" colSpan={2}>Resultat efter finansiella poster</td>
                          <td className="py-2 text-right">{money(report.result)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Balansräkning */}
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">Balansräkning per {reportYear}-12-31</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <tbody>
                        <tr><td className="pt-2 pb-1 font-medium text-muted-foreground" colSpan={3}>Tillgångar</td></tr>
                        {report.assets.map((r) => (
                          <tr key={r.account_number} className="border-t border-border/60">
                            <td className="py-1 font-mono w-16">{r.account_number}</td>
                            <td className="py-1">{r.name}</td>
                            <td className="py-1 text-right">{money(r.amount)}</td>
                          </tr>
                        ))}
                        <tr className="border-t border-border font-medium">
                          <td className="py-1.5" colSpan={2}>Summa tillgångar</td>
                          <td className="py-1.5 text-right">{money(report.assetsTotal)}</td>
                        </tr>
                        <tr><td className="pt-4 pb-1 font-medium text-muted-foreground" colSpan={3}>Eget kapital och skulder</td></tr>
                        {[...report.equity, ...report.liabilities].map((r) => (
                          <tr key={r.account_number} className="border-t border-border/60">
                            <td className="py-1 font-mono w-16">{r.account_number}</td>
                            <td className="py-1">{r.name}</td>
                            <td className="py-1 text-right">{money(r.amount)}</td>
                          </tr>
                        ))}
                        <tr className="border-t border-border/60">
                          <td className="py-1 font-mono w-16">–</td>
                          <td className="py-1">Årets resultat</td>
                          <td className="py-1 text-right">{money(report.result)}</td>
                        </tr>
                        <tr className="border-t border-border font-medium">
                          <td className="py-1.5" colSpan={2}>Summa eget kapital och skulder</td>
                          <td className="py-1.5 text-right">{money(report.equitySideTotal)}</td>
                        </tr>
                        <tr className="border-t-2 border-foreground font-semibold">
                          <td className="py-2" colSpan={2}>Kontrollsumma</td>
                          <td className={`py-2 text-right ${Math.abs(report.diff) < 0.005 ? "text-green-600" : "text-destructive"}`}>
                            {Math.abs(report.diff) < 0.005 ? "Balanserar" : `Diff ${money(report.diff)}`}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>


        {/* Huvudbok */}
        <TabsContent value="ledger">
          <Card>
            <CardHeader>
              <CardTitle>Huvudbok</CardTitle>
              <CardDescription>Alla konteringar grupperade per konto.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {balances.map((b) => {
                const rows = allLines
                  .filter((l) => l.account_number === b.account_number)
                  .map((l) => {
                    const v = vouchers.find((x) => x.id === l.voucher_id);
                    return { ...l, v };
                  })
                  .sort((a, b2) => (a.v?.voucher_number ?? 0) - (b2.v?.voucher_number ?? 0));
                return (
                  <div key={b.account_number}>
                    <h3 className="text-sm font-semibold mb-1">
                      {b.account_number} – {b.name}{" "}
                      <span className="text-muted-foreground font-normal">saldo {money(b.saldo)} kr</span>
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <tbody>
                          {rows.map((r) => (
                            <tr key={r.id} className="border-t border-border/60">
                              <td className="py-1 font-mono w-16">V{r.v?.voucher_number ?? "?"}</td>
                              <td className="py-1 w-24 text-muted-foreground">{r.v?.voucher_date}</td>
                              <td className="py-1">{r.v?.description}</td>
                              <td className="py-1 text-right w-24">{Number(r.debit) ? money(Number(r.debit)) : "–"}</td>
                              <td className="py-1 text-right w-24">{Number(r.credit) ? money(Number(r.credit)) : "–"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Journal */}
        <TabsContent value="journal">
          <Card>
            <CardHeader>
              <CardTitle>Verifikationsjournal per månad</CardTitle>
              <CardDescription>Exportera månadens verifikat till PDF eller CSV.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-end gap-3">
                <div className="space-y-1.5">
                  <Label>Månad</Label>
                  <Select value={monthKey} onValueChange={setMonthKey}>
                    <SelectTrigger className="min-w-[180px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {monthOptions.map((k) => (
                        <SelectItem key={k} value={k}>{monthLabel(k)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button variant="outline" onClick={exportCsv}>
                  <FileSpreadsheet className="h-4 w-4 mr-1.5" />CSV
                </Button>
                <Button variant="outline" onClick={exportPdf} disabled={exporting}>
                  {exporting ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <FileDown className="h-4 w-4 mr-1.5" />}
                  PDF
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">
                {monthVouchers.length} verifikat i {monthLabel(monthKey)}.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={!!attachment} onOpenChange={(o) => !o && setAttachment(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex flex-wrap items-center gap-3 text-base">
              Underlag
              {attachment && (
                <a
                  href={attachment.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-sm font-normal text-primary underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />Öppna i ny flik
                </a>
              )}
            </DialogTitle>
          </DialogHeader>
          {attachment && (
            attachment.isPdf ? (
              <iframe src={attachment.url} title="Underlag" className="w-full h-[70vh] rounded-md border border-border" />
            ) : (
              <img
                src={attachment.url}
                alt="Underlag"
                className="w-full max-h-[70vh] object-contain rounded-md border border-border bg-muted"
              />
            )
          )}
        </DialogContent>
      </Dialog>

      {/* Redigera verifikat */}
      <Dialog open={!!editVoucher} onOpenChange={(o) => !o && setEditVoucher(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base">
              Redigera verifikat {editVoucher ? `V${editVoucher.voucher_number}` : ""}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="bk-edit-date">Datum</Label>
                <Input id="bk-edit-date" type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="bk-edit-desc">Beskrivning</Label>
                <Input id="bk-edit-desc" value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
              </div>
            </div>

            <div className="space-y-1.5 sm:max-w-xs">
              <Label>Typ av verifikat</Label>
              <Select value={editType} onValueChange={(v) => setEditType(v as VoucherType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {VOUCHER_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Konteringsrader</Label>
              {editLines.map((l, i) => (
                <div key={i} className="grid gap-2 sm:grid-cols-[1fr_120px_120px_auto_40px] items-center">
                  <Select
                    value={l.account_number}
                    onValueChange={(val) =>
                      setEditLines((p) => p.map((x, j) => (j === i ? { ...x, account_number: val } : x)))
                    }
                  >
                    <SelectTrigger><SelectValue placeholder="Konto" /></SelectTrigger>
                    <SelectContent>
                      {accounts.map((a) => (
                        <SelectItem key={a.id} value={a.account_number}>
                          {a.account_number} – {a.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    inputMode="decimal"
                    placeholder="Debet"
                    value={l.debit}
                    onChange={(e) => setEditLines((p) => p.map((x, j) => (j === i ? { ...x, debit: e.target.value } : x)))}
                  />
                  <Input
                    inputMode="decimal"
                    placeholder="Kredit"
                    value={l.credit}
                    onChange={(e) => setEditLines((p) => p.map((x, j) => (j === i ? { ...x, credit: e.target.value } : x)))}
                  />
                  <label className="flex items-center gap-1.5 text-xs text-muted-foreground whitespace-nowrap">
                    <Checkbox
                      checked={!!l.credit && !l.debit}
                      aria-label="Byt mellan debet och kredit"
                      onCheckedChange={() =>
                        setEditLines((p) => p.map((x, j) => (j === i ? { ...x, debit: x.credit, credit: x.debit } : x)))
                      }
                    />
                    Kredit
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Ta bort rad"
                    onClick={() => setEditLines((p) => p.filter((_, j) => j !== i))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditLines((p) => [...p, { account_number: "", debit: "", credit: "" }])}
              >
                <Plus className="h-4 w-4 mr-1.5" />Lägg till rad
              </Button>
            </div>

            <div className="flex items-start gap-2 rounded-md border p-3">
              <Checkbox
                id="bk-edit-reverse"
                checked={editReverseCharge}
                onCheckedChange={(c: boolean | "indeterminate") => toggleEditReverseCharge(c === true)}
              />
              <div className="space-y-0.5">
                <Label htmlFor="bk-edit-reverse" className="cursor-pointer">Omvänd skattskyldighet</Label>
                <p className="text-xs text-muted-foreground">
                  Kostnadskonto (debet) och 1931 (kredit) behålls oförändrade. 25% av underlaget debiteras 2614 och krediteras 2615.
                </p>
              </div>
            </div>



            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span>Debet: <strong>{money(editDebit)}</strong> kr</span>
              <span>Kredit: <strong>{money(editCredit)}</strong> kr</span>
              {editDebit + editCredit > 0 && (
                <Badge variant={editBalanced ? "default" : "destructive"}>
                  {editBalanced ? "Balanserar" : "Balanserar inte"}
                </Badge>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bk-edit-file">Byt underlag (valfritt)</Label>
              <Input
                id="bk-edit-file"
                type="file"
                accept="image/*,application/pdf"
                onChange={(e) => setEditFile(e.target.files?.[0] ?? null)}
              />
              {editVoucher?.attachment_path && !editFile && (
                <p className="text-xs text-muted-foreground break-all">Nuvarande: {editVoucher.attachment_path}</p>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <Button onClick={saveVoucherEdit} disabled={savingEdit}>
                {savingEdit ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                Spara ändringar
              </Button>
              <Button variant="ghost" onClick={() => setEditVoucher(null)} disabled={savingEdit}>Avbryt</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}

function Row({ label, value, strong, tone }: {
  label: string;
  value: string;
  strong?: boolean;
  tone?: "ok" | "warn";
}) {
  const toneClass = tone === "ok" ? "text-green-600" : tone === "warn" ? "text-destructive" : "";
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className={`tabular-nums ${strong ? "font-semibold" : ""} ${toneClass}`}>{value}</span>
    </div>
  );
}
