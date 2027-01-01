import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileText, Loader2, Plus, Save, ScrollText, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { deliverFile } from "@/lib/app-share";
import { AnnualArchive } from "./AnnualArchive";
import {
  COMPANY_NAME, MANUAL_PREV_FIELDS, annualReportMissing, defaultAnnualForm, fiscalYearPeriod, formatKr, k2Totals, ledgerYear,
  defaultClosingYear, manualPrevLeaves, minutesMissing, parseAnnualForm, resultClosingLines, suggestedTax, taxClosingLines,
  type AnnualFigures, type AnnualForm, type LedgerLine, type LedgerVoucher, type PostingLine, type VoucherType,
} from "@/lib/k2-report";

export type ClosingPrefill = { date: string; description: string; type: VoucherType; lines: PostingLine[] };

type Props = {
  vouchers: LedgerVoucher[];
  lines: LedgerLine[];
  yearOptions: string[];
  onPrefill: (prefill: ClosingPrefill) => void;
};

const CHECKLIST = [
  "Organisationsnummer, säte och räkenskapsårets datum är korrekta.",
  "Bolaget får tillämpa K2 för räkenskapsåret.",
  "Alla belopp stämmer mot avstämd bokföring och jämförelsetal.",
  "Skatt på årets resultat är bedömd (förslaget tar inte hänsyn till skattemässiga justeringar).",
  "Samtliga styrelseledamöter och eventuell VD har undertecknat.",
  "Årsstämman har hållits och fastställelseintyget är ifyllt.",
  "Revisionsplikten och bolagsordningens krav på revisor har kontrollerats.",
  "Årsredovisningen lämnas till Bolagsverket inom sju månader. Stämmoprotokollet sparas av bolaget och skickas inte med.",
];

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return <div className={`space-y-1.5 ${className ?? ""}`}><Label>{label}</Label>{children}</div>;
}

function Section({ title, hint, children, open }: { title: string; hint?: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details className="rounded-lg border border-border" open={open}>
      <summary className="cursor-pointer select-none px-3 py-2.5 text-sm font-semibold">
        {title}{hint ? <span className="ml-2 font-normal text-muted-foreground">{hint}</span> : null}
      </summary>
      <div className="space-y-4 border-t border-border p-3">{children}</div>
    </details>
  );
}

/** Årsbokslut: bokslutsverifikat, K2-årsredovisning och årsstämmoprotokoll för valt räkenskapsår. */
export function AnnualClosing({ vouchers, lines, yearOptions, onPrefill }: Props) {
  const qc = useQueryClient();
  const [selectedYear, setYear] = useState<string | null>(null);
  const archivesQ = useQuery({ queryKey: ["bk-year-archives"], queryFn: async () => {
    const { data, error } = await supabase.from("bookkeeping_year_archives").select("fiscal_year,archive_id,status,storage_path,archived_at,manifest").order("fiscal_year", { ascending: false });
    if (error) throw error;
    return data ?? [];
  } });
  const year = selectedYear ?? defaultClosingYear(vouchers, new Date().getFullYear(),
    (archivesQ.data ?? []).filter((a) => a.status === "archived").map((a) => a.fiscal_year));
  const [form, setForm] = useState<AnnualForm>(defaultAnnualForm);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState<"report" | "minutes" | null>(null);

  const savedQ = useQuery({
    queryKey: ["bk-annual-report", year],
    enabled: archivesQ.isSuccess,
    queryFn: async () => {
      const { data, error } = await supabase.from("bookkeeping_annual_reports").select("data").eq("fiscal_year", year).maybeSingle();
      if (error) throw error;
      return data?.data ?? null;
    },
  });
  useEffect(() => {
    if (savedQ.isSuccess) setForm(parseAnnualForm(savedQ.data));
  }, [savedQ.isSuccess, savedQ.data, year]);

  const set = <K extends keyof AnnualForm>(key: K, value: AnnualForm[K]) => setForm((f) => ({ ...f, [key]: value }));

  const ledger = useMemo(() => ledgerYear(vouchers, lines, year), [vouchers, lines, year]);
  const prevLedger = useMemo(() => ledgerYear(vouchers, lines, String(Number(year) - 1)), [vouchers, lines, year]);
  const figures: AnnualFigures = useMemo(() => ({
    year,
    current: ledger.leaves,
    previous: prevLedger.hasData ? prevLedger.leaves : form.manualPrev ? manualPrevLeaves(form.prev) : null,
    diff: ledger.diff,
  }), [year, ledger, prevLedger, form.manualPrev, form.prev]);
  const totals = k2Totals(figures.current);
  const period = fiscalYearPeriod(year);
  const reportMissing = annualReportMissing(form, figures);
  const protocolMissing = minutesMissing(form);
  const taxBooked = Math.abs(ledger.bookedTax) >= 0.005;
  const tax = suggestedTax(ledger.resultBeforeTaxRaw);
  const remainingResult = ledger.resultRaw - ledger.bookedResult;
  const resultClosed = Math.abs(remainingResult) < 0.005 && Math.abs(ledger.bookedResult) >= 0.005;

  async function save(silent = false) {
    setSaving(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const { error } = await supabase.from("bookkeeping_annual_reports").upsert({
        fiscal_year: year, data: form, updated_by: userData.user?.id ?? null, updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      qc.setQueryData(["bk-annual-report", year], form);
      if (!silent) toast.success(`Uppgifterna för ${year} är sparade`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Kunde inte spara uppgifterna");
    } finally {
      setSaving(false);
    }
  }

  async function download(kind: "report" | "minutes") {
    setBusy(kind);
    try {
      void save(true);
      const bytes = kind === "report"
        ? await (await import("@/lib/k2-annual-report-pdf")).createAnnualReportPdf(form, figures)
        : await (await import("@/lib/agm-minutes-pdf")).createAgmMinutesPdf(form, figures);
      const name = kind === "report" ? `Arsredovisning-${COMPANY_NAME.replace(/\s/g, "-")}-${year}.pdf` : `Arsstammoprotokoll-${COMPANY_NAME.replace(/\s/g, "-")}-${year}.pdf`;
      await deliverFile(new Blob([bytes as BlobPart], { type: "application/pdf" }), name);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Kunde inte skapa PDF:en");
    } finally {
      setBusy(null);
    }
  }

  const prevGroups = useMemo(() => {
    const groups = new Map<string, typeof MANUAL_PREV_FIELDS>();
    for (const f of MANUAL_PREV_FIELDS) groups.set(f.group, [...(groups.get(f.group) ?? []), f]);
    return [...groups.entries()];
  }, []);

  if (archivesQ.isPending) return <p className="text-sm text-muted-foreground">Läser räkenskapsår …</p>;
  if (archivesQ.isError) return <div className="space-y-2"><p className="text-sm text-destructive">Årsarkiven kunde inte läsas.</p><Button variant="outline" onClick={() => void archivesQ.refetch()}>Försök igen</Button></div>;

  return (
    <div className="space-y-4">
      <AnnualArchive key={year} year={year} form={form} />
      <Card>
        <CardHeader>
          <CardTitle>Årsbokslut</CardTitle>
          <CardDescription>
            Bokslutsverifikat, K2-årsredovisning och årsstämmoprotokoll för {COMPANY_NAME}. Siffrorna hämtas från bokförda verifikat.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <Field label="Räkenskapsår" className="w-[150px]">
              <Select value={year} onValueChange={setYear}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{[...new Set([...yearOptions, year])].sort((a, b) => Number(b) - Number(a)).map((y) => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <span className="mb-2 text-sm text-muted-foreground">{period.label}</span>
            <Badge variant={Math.abs(ledger.diff) < 0.5 ? "default" : "destructive"} className="mb-2">
              {Math.abs(ledger.diff) < 0.5 ? "Balansräkningen går ihop" : `Balansdifferens ${formatKr(ledger.diff)} kr`}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            {[
              ["Nettoomsättning", figures.current["nettoomsattning"] ?? 0],
              ["Resultat före skatt", totals.foreSkatt],
              ["Årets resultat", totals.aretsResultat],
              ["Summa tillgångar", totals.tillgangar],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-lg border border-border p-3">
                <div className="text-xs text-muted-foreground">{label}</div>
                <div className="text-base font-semibold tabular-nums">{formatKr(Number(value))} kr</div>
              </div>
            ))}
          </div>

          <div className="space-y-2 rounded-lg border border-border p-3">
            <h3 className="text-sm font-semibold">Bokslutsverifikat</h3>
            <p className="text-xs text-muted-foreground">
              Knapparna öppnar ett ifyllt bokslutsverifikat per {year}-12-31 som du granskar och sparar. Inget bokförs automatiskt.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline" size="sm" disabled={taxBooked || !tax}
                onClick={() => onPrefill({ date: `${year}-12-31`, description: `Skatt på årets resultat ${year}`, type: "bokslut", lines: taxClosingLines(ledger.resultBeforeTaxRaw) })}
              >
                1. Skatt på årets resultat
              </Button>
              <Button
                variant="outline" size="sm" disabled={resultClosed || Math.abs(remainingResult) < 0.005}
                onClick={() => onPrefill({ date: `${year}-12-31`, description: `Årets resultat ${year}`, type: "bokslut", lines: resultClosingLines(remainingResult) })}
              >
                2. Årets resultat till eget kapital
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {taxBooked
                ? `Skatt är bokförd: ${formatKr(ledger.bookedTax)} kr.`
                : tax
                  ? `Förslag på skatt: ${formatKr(tax)} kr (20,6 % av resultat före skatt, utan skattemässiga justeringar).`
                  : "Ingen skatt föreslås eftersom resultatet före skatt inte är positivt."}
              {" "}{resultClosed ? "Årets resultat är fört till konto 2099." : tax && !taxBooked ? "Bokför skatten först, sedan årets resultat." : ""}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Uppgifter till årsredovisning och protokoll</CardTitle>
          <CardDescription>Fyll i en gång – uppgifterna sparas per räkenskapsår och används i båda handlingarna.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {savedQ.isLoading ? <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /> : (
            <>
              <Section title="Bolaget och förvaltningsberättelsen" open>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Organisationsnummer"><Input value={form.orgNr} onChange={(e) => set("orgNr", e.target.value)} placeholder="556000-0000" /></Field>
                  <Field label="Styrelsens säte (kommun)"><Input value={form.seat} onChange={(e) => set("seat", e.target.value)} placeholder="T.ex. Stockholm" /></Field>
                </div>
                <Field label="Verksamheten – kort och sakligt">
                  <Textarea rows={3} value={form.business} onChange={(e) => set("business", e.target.value)} placeholder="Bolaget utvecklar och säljer …" />
                </Field>
                <Field label="Väsentliga händelser under räkenskapsåret">
                  <Textarea rows={2} value={form.events} onChange={(e) => set("events", e.target.value)} />
                </Field>
                <div className="space-y-2">
                  <label className="flex items-start gap-2 text-sm">
                    <Checkbox checked={form.includeControlBalance} onCheckedChange={(c: boolean | "indeterminate") => set("includeControlBalance", c === true)} className="mt-0.5" />
                    <span>Ta med upplysning om kontrollbalansräkning</span>
                  </label>
                  <p className="text-xs text-muted-foreground">Valfritt. Tas bara med i årsredovisningen när du kryssar i valet. Texten behålls om du avmarkerar.</p>
                  {form.includeControlBalance && (
                    <Field label="Upplysning om kontrollbalansräkning">
                      <Textarea aria-label="Upplysning om kontrollbalansräkning" rows={3} value={form.controlBalanceText} onChange={(e) => set("controlBalanceText", e.target.value)} placeholder="Beskriv vad som har hänt, relevanta datum och eventuella åtgärder." />
                      <p className="text-xs text-muted-foreground">Din text läggs under Väsentliga händelser under räkenskapsåret. Inga datum eller slutsatser fylls i automatiskt.</p>
                    </Field>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label={`Medelantal anställda ${year}`}><Input inputMode="decimal" value={form.employees} onChange={(e) => set("employees", e.target.value)} /></Field>
                  <Field label={`Medelantal anställda ${Number(year) - 1}`}><Input inputMode="decimal" value={form.employeesPrev} onChange={(e) => set("employeesPrev", e.target.value)} placeholder="Lämna tomt första året" /></Field>
                  <Field label="Föreslagen utdelning (kr)"><Input inputMode="numeric" value={form.dividend} onChange={(e) => set("dividend", e.target.value)} /></Field>
                </div>
              </Section>

              {!prevLedger.hasData && (
                <Section title="Jämförelsetal" hint={`${Number(year) - 1} är inte bokfört här`}>
                  <label className="flex items-start gap-2 text-sm">
                    <Checkbox checked={form.manualPrev} onCheckedChange={(c: boolean | "indeterminate") => set("manualPrev", c === true)} className="mt-0.5" />
                    <span>Bolaget har ett tidigare räkenskapsår – jag fyller i jämförelsetalen för hand. Lämna urkryssad om {year} är bolagets första räkenskapsår.</span>
                  </label>
                  {form.manualPrev && prevGroups.map(([group, fields]) => (
                    <div key={group} className="space-y-2">
                      <h4 className="text-xs font-semibold text-muted-foreground">{group}</h4>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {fields.map((f) => (
                          <div key={f.key} className="grid grid-cols-[minmax(0,1fr)_110px] items-center gap-2">
                            <span className="text-xs">{f.label}</span>
                            <Input
                              inputMode="numeric" className="h-8 text-right" aria-label={f.label} value={form.prev[f.key] ?? ""}
                              onChange={(e) => set("prev", { ...form.prev, [f.key]: e.target.value })}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </Section>
              )}

              <Section title="Noter" hint="enbart de som behövs tas med">
                <p className="text-xs text-muted-foreground">
                  Redovisningsprinciper och medelantalet anställda tas alltid med. Övriga noter tas med när du fyller i dem eller när posten finns i balansräkningen.
                </p>
                <Field label="Anläggningstillgångar (anskaffningsvärden, årets förändringar, avskrivningar)">
                  <Textarea rows={2} value={form.noteFixedAssets} onChange={(e) => set("noteFixedAssets", e.target.value)} />
                </Field>
                <Field label="Långfristiga skulder (förfallotider, säkerheter)">
                  <Textarea rows={2} value={form.noteLongTermDebt} onChange={(e) => set("noteLongTermDebt", e.target.value)} />
                </Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Ställda säkerheter"><Input value={form.notePledged} onChange={(e) => set("notePledged", e.target.value)} placeholder="Lämna tomt om inga" /></Field>
                  <Field label="Eventualförpliktelser"><Input value={form.noteContingent} onChange={(e) => set("noteContingent", e.target.value)} placeholder="Lämna tomt om inga" /></Field>
                </div>
                <Field label="Väsentliga händelser efter räkenskapsårets slut">
                  <Textarea rows={2} value={form.noteAfterYear} onChange={(e) => set("noteAfterYear", e.target.value)} placeholder="Lämna tomt om inga" />
                </Field>
              </Section>

              <Section title="Underskrifter och fastställelseintyg">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Ort"><Input value={form.signPlace} onChange={(e) => set("signPlace", e.target.value)} /></Field>
                  <Field label="Datum för underskrift"><Input type="date" value={form.signDate} onChange={(e) => set("signDate", e.target.value)} /></Field>
                </div>
                <div className="space-y-2">
                  <Label>Undertecknare (samtliga styrelseledamöter och eventuell VD)</Label>
                  <p className="text-xs text-muted-foreground">VD skriver under som verkställande direktör. En suppleant undertecknar som ersättande styrelseledamot bara om personen har trätt in i en ledamots ställe. Kontrollera rollerna mot bolagets registreringsbevis.</p>
                  {form.signers.map((s, i) => (
                    <div key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2">
                      <Input aria-label="Namn" placeholder="Namn" value={s.name} onChange={(e) => set("signers", form.signers.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                      <Input aria-label="Befattning" placeholder="Befattning" value={s.role} onChange={(e) => set("signers", form.signers.map((x, j) => (j === i ? { ...x, role: e.target.value } : x)))} />
                      <Button type="button" variant="ghost" size="icon" aria-label="Ta bort undertecknare" disabled={form.signers.length < 2} onClick={() => set("signers", form.signers.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  ))}
                  <Button type="button" variant="outline" size="sm" onClick={() => set("signers", [...form.signers, { name: "", role: "Styrelseledamot" }])}><Plus className="mr-1.5 h-4 w-4" />Lägg till undertecknare</Button>
                </div>
                <div className="space-y-2">
                  <Label>Fastställelseintyget undertecknas av</Label>
                  <p className="text-xs text-muted-foreground">Intyget innehåller att kopian överensstämmer med originalet. Vid inskick på papper ska fastställelseintyget undertecknas i original av en styrelseledamot eller VD.</p>
                  {form.certSigners.map((s, i) => (
                    <div key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2">
                      <Input aria-label={`Namn fastställelseintyg ${i + 1}`} placeholder="Namn" value={s.name} onChange={(e) => set("certSigners", form.certSigners.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                      <Input aria-label={`Befattning fastställelseintyg ${i + 1}`} placeholder="Befattning" value={s.role} onChange={(e) => set("certSigners", form.certSigners.map((x, j) => (j === i ? { ...x, role: e.target.value } : x)))} />
                      <Button type="button" variant="ghost" size="icon" aria-label="Ta bort undertecknare på fastställelseintyg" disabled={form.certSigners.length < 2} onClick={() => set("certSigners", form.certSigners.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  ))}
                  <Button type="button" variant="outline" size="sm" onClick={() => set("certSigners", [...form.certSigners, { name: "", role: "Styrelseledamot" }])}><Plus className="mr-1.5 h-4 w-4" />Lägg till undertecknare</Button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Datum för fastställelseintyget"><Input type="date" value={form.certDate} onChange={(e) => set("certDate", e.target.value)} /></Field>
                </div>
              </Section>

              <Section title="Årsstämma" hint="till protokollet och fastställelseintyget">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Datum för stämman"><Input type="date" value={form.agmDate} onChange={(e) => set("agmDate", e.target.value)} /></Field>
                  <Field label="Ort"><Input value={form.agmPlace} disabled={form.agmDigital} onChange={(e) => set("agmPlace", e.target.value)} /></Field>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={form.agmDigital} onCheckedChange={(c: boolean | "indeterminate") => set("agmDigital", c === true)} />
                  Stämman hölls helt digitalt
                </label>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Stämmans ordförande"><Input value={form.chair} onChange={(e) => set("chair", e.target.value)} /></Field>
                  <Field label="Protokollförare"><Input value={form.secretary} onChange={(e) => set("secretary", e.target.value)} placeholder="Tomt = ordföranden" /></Field>
                  <Field label="Justerare"><Input value={form.adjusters} onChange={(e) => set("adjusters", e.target.value)} placeholder="Tomt om ingen behövs" /></Field>
                </div>
                <p className="text-xs text-muted-foreground">
                  Justerare behövs inte om ordföranden, ensam eller tillsammans med protokollföraren, företräder samtliga aktier.
                </p>
                <div className="space-y-2">
                  <Label>Röstlängd</Label>
                  {form.shareholders.map((s, i) => {
                    const edit = (patch: Partial<typeof s>) => set("shareholders", form.shareholders.map((x, j) => (j === i ? { ...x, ...patch } : x)));
                    return (
                      <div key={i} className="grid grid-cols-2 gap-2 rounded-md border border-border p-2 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_90px_90px_minmax(0,1fr)_auto]">
                        <Input aria-label="Aktieägare" placeholder="Aktieägare" value={s.name} onChange={(e) => edit({ name: e.target.value })} />
                        <Input aria-label="Ombud eller biträde" placeholder="Ombud/biträde" value={s.proxy} onChange={(e) => edit({ proxy: e.target.value })} />
                        <Input aria-label="Antal aktier" placeholder="Aktier" inputMode="numeric" value={s.shares} onChange={(e) => edit({ shares: e.target.value, votes: s.votes === s.shares ? e.target.value : s.votes })} />
                        <Input aria-label="Antal röster" placeholder="Röster" inputMode="numeric" value={s.votes} onChange={(e) => edit({ votes: e.target.value })} />
                        <Input aria-label="Aktieslag" placeholder="Aktieslag" value={s.shareClass} onChange={(e) => edit({ shareClass: e.target.value })} />
                        <Button type="button" variant="ghost" size="icon" aria-label="Ta bort aktieägare" disabled={form.shareholders.length < 2} onClick={() => set("shareholders", form.shareholders.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    );
                  })}
                  <Button type="button" variant="outline" size="sm" onClick={() => set("shareholders", [...form.shareholders, { name: "", proxy: "", shares: "", votes: "", shareClass: "Stamaktier" }])}><Plus className="mr-1.5 h-4 w-4" />Lägg till aktieägare</Button>
                </div>
                <label className="flex items-start gap-2 text-sm">
                  <Checkbox checked={form.allSharesPresent} onCheckedChange={(c: boolean | "indeterminate") => set("allSharesPresent", c === true)} className="mt-0.5" />
                  <span>Samtliga aktier var företrädda. Avmarkera om inte – då anger protokollet att kallelsen skett i behörig ordning.</span>
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={form.discharge} onCheckedChange={(c: boolean | "indeterminate") => set("discharge", c === true)} />
                  Ansvarsfrihet beviljades för valda roller
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={form.dischargeDeputy} onCheckedChange={(c: boolean | "indeterminate") => set("dischargeDeputy", c === true)} />
                  Ta med styrelsesuppleanten i ansvarsfriheten
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={form.dischargeCeo} onCheckedChange={(c: boolean | "indeterminate") => set("dischargeCeo", c === true)} />
                  Ta med verkställande direktören i ansvarsfriheten
                </label>
                <Field label="Verkställande direktör under räkenskapsåret">
                  <Input aria-label="Verkställande direktör under räkenskapsåret" value={form.ceo} onChange={(e) => set("ceo", e.target.value)} />
                </Field>
                <Field label="Jävsanteckning vid ansvarsfrihet">
                  <Textarea aria-label="Jävsanteckning vid ansvarsfrihet" rows={3} value={form.dischargeAbstentions} onChange={(e) => set("dischargeAbstentions", e.target.value)} />
                </Field>
                <p className="text-xs text-muted-foreground">Kontrollera att anteckningen motsvarar hur besluten faktiskt fattades. Ingen får rösta om sin egen ansvarsfrihet, inte heller genom ombud. Namnet på VD avser räkenskapsåret, inte ett val av VD på stämman.</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Vald styrelse (ledamöter)"><Input value={form.board} onChange={(e) => set("board", e.target.value)} placeholder="Namn, Namn" /></Field>
                  <Field label="Styrelsesuppleant"><Input value={form.deputies} onChange={(e) => set("deputies", e.target.value)} placeholder="Tomt om ingen" /></Field>
                  <Field label="Revisor"><Input value={form.auditor} onChange={(e) => set("auditor", e.target.value)} placeholder="Tomt = bolaget har ingen revisor" /></Field>
                  <Field label="Arvoden"><Input value={form.fees} onChange={(e) => set("fees", e.target.value)} /></Field>
                </div>
                <Field label="Övriga beslut (ange förslag och röstsiffror om omröstning skedde)">
                  <Textarea rows={2} value={form.otherDecisions} onChange={(e) => set("otherDecisions", e.target.value)} placeholder="Lämna tomt om inga" />
                </Field>
              </Section>

              {(reportMissing.length > 0 || protocolMissing.length > 0) && (
                <div className="grid gap-3 text-xs sm:grid-cols-2">
                  {reportMissing.length > 0 && (
                    <div className="rounded-lg border border-border p-3">
                      <div className="mb-1 font-semibold">Saknas i årsredovisningen (skrivs ut som utkast)</div>
                      <ul className="list-disc space-y-0.5 pl-4 text-muted-foreground">{reportMissing.map((m) => <li key={m}>{m}</li>)}</ul>
                    </div>
                  )}
                  {protocolMissing.length > 0 && (
                    <div className="rounded-lg border border-border p-3">
                      <div className="mb-1 font-semibold">Saknas i årsstämmoprotokollet</div>
                      <ul className="list-disc space-y-0.5 pl-4 text-muted-foreground">{protocolMissing.map((m) => <li key={m}>{m}</li>)}</ul>
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => save()} disabled={saving}>
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}Spara uppgifter
                </Button>
                <Button onClick={() => download("report")} disabled={busy !== null}>
                  {busy === "report" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileText className="mr-2 h-4 w-4" />}Skapa K2-årsredovisning (PDF)
                </Button>
                <Button onClick={() => download("minutes")} disabled={busy !== null}>
                  {busy === "minutes" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ScrollText className="mr-2 h-4 w-4" />}Skapa årsstämmoprotokoll (PDF)
                </Button>
              </div>

              <Section title="Slutkontroll före inlämning">
                <ul className="list-disc space-y-1 pl-4 text-sm text-muted-foreground">{CHECKLIST.map((c) => <li key={c}>{c}</li>)}</ul>
              </Section>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
