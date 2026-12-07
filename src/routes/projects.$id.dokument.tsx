import { createFileRoute, useParams, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { APP_WEB_MANAGED_TEXT, useAppMode } from "@/lib/app-mode";
import { AppAddonLocked } from "@/components/AppAddonLocked";
import { SafetyPlanSettings } from "@/components/SafetyPlanSettings";
import { DocumentShareDialog } from "@/components/DocumentShareDialog";
import { toast } from "sonner";
import {
  FileCheck2,
  Check,
  X,
  Smartphone,
  Upload,
  Loader2,
  ExternalLink,
  Download,
  Info,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { AddonCheckoutDialog } from "@/components/AddonCheckoutDialog";
import { getStripeEnvironment } from "@/lib/stripe";
import { cancelDocumentsAddon } from "@/utils/payments.functions";
import { askConfirm } from "@/components/ConfirmHost";
import {
  getDocumentsOverview,
  uploadProjectDocument,
  setDocumentVisibility,
  getDocumentFileUrl,
  exportProjectDocumentsZip,
} from "@/lib/documents.functions";
import {
  ADDON_PRICE_LABEL,
  DOC_LABELS,
  DOC_WHY,
  MAX_FILE_BYTES,
  FILE_TOO_LARGE_MESSAGE,
  formatBytes,
  formatDate,
  type DocumentRow,
} from "@/lib/documents.shared";
import { addonFirstChargeDate, addonStatusLabel, formatSwedishDate } from "@/lib/addon-trial";
import { addonBillingLabel } from "@/lib/construction-addon";

export const Route = createFileRoute("/projects/$id/dokument")({
  head: () => ({
    meta: [
      { title: "Arbetsmiljö & Dokument – Byggliggaren" },
      {
        name: "description",
        content:
          "Samla arbetsmiljöplan, riskbedömning, F-skattebevis och bygglov för byggprojektet och visa dem vid kontroll.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { property: "og:title", content: "Arbetsmiljö & Dokument – Byggliggaren" },
      {
        property: "og:description",
        content: "Dokumenten som ska kunna visas upp vid en oanmäld kontroll på arbetsplatsen.",
      },
    ],
  }),
  component: DocumentsAdmin,
});

function DocumentStatus({ row }: { row: DocumentRow }) {
  const label = row.filename ? "Uppladdad" : "Inte uppladdad";
  return <span title={label} className={`inline-flex h-5 w-5 shrink-0 items-center justify-center ${row.filename ? "text-success" : "text-destructive"}`}>
    {row.filename ? <Check aria-hidden="true" className="h-4 w-4" /> : <X aria-hidden="true" className="h-4 w-4" />}
    <span className="sr-only">{label}</span>
  </span>;
}

function DocumentsAdmin() {
  const { id } = useParams({ from: "/projects/$id/dokument" });
  const qc = useQueryClient();
  const load = useServerFn(getDocumentsOverview);
  const upload = useServerFn(uploadProjectDocument);
  const setVisibility = useServerFn(setDocumentVisibility);
  const fileUrl = useServerFn(getDocumentFileUrl);
  const exportZip = useServerFn(exportProjectDocumentsZip);
  const cancelAddon = useServerFn(cancelDocumentsAddon);

  const { data, isLoading } = useQuery({
    queryKey: ["project-documents", id],
    queryFn: () => load({ data: { projectId: id, environment: getStripeEnvironment() } }),
  });

  const [detail, setDetail] = useState<DocumentRow | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const nativeApp = useAppMode().native;
  const [exporting, setExporting] = useState(false);
  const fileInput = useRef<HTMLInputElement | null>(null);
  const pendingRow = useRef<DocumentRow | null>(null);

  const rows = data?.rows ?? [];
  const readOnly = data?.retention.locked ?? false;
  const notBygg = !!data && (data.project.industry ?? "bygg") !== "bygg";

  if (notBygg) {
    return (
      <div className="border border-dashed border-border rounded-md p-10 text-center">
        <p className="text-muted-foreground">
          Arbetsmiljö & Dokument är en funktion för bygg- och anläggningsprojekt.
        </p>
        <Button asChild variant="outline" size="sm" className="mt-4">
          <Link to="/projects/$id" params={{ id }}>Tillbaka till projektet</Link>
        </Button>
      </div>
    );
  }

  function pickFile(row: DocumentRow) {
    pendingRow.current = row;
    fileInput.current?.click();
  }

  async function onFileChosen(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    const row = pendingRow.current;
    if (!file || !row) return;
    if (file.size > MAX_FILE_BYTES) {
      toast.error(FILE_TOO_LARGE_MESSAGE);
      return;
    }
    if (!["application/pdf", "image/jpeg", "image/jpg", "image/png"].includes(file.type)) {
      toast.error("Filtypen stöds inte. Ladda upp PDF, JPG eller PNG.");
      return;
    }
    setBusyKey(row.key);
    try {
      const buffer = new Uint8Array(await file.arrayBuffer());
      let binary = "";
      for (let i = 0; i < buffer.length; i += 8192) {
        binary += String.fromCharCode(...buffer.subarray(i, i + 8192));
      }
      await upload({
        data: {
          projectId: id,
          documentType: row.documentType,
          subcontractorId: row.subcontractorId,
          filename: file.name,
          mimeType: file.type,
          base64: btoa(binary),
        },
      });
      toast.success("Dokumentet är uppladdat");
      await qc.invalidateQueries({ queryKey: ["project-documents", id] });
      await qc.invalidateQueries({ queryKey: ["documents-badge", id] });
      await qc.invalidateQueries({ queryKey: ["safety-plan", id] });
      setDetail(null);
    } catch (err: any) {
      toast.error(err?.message ?? "Uppladdningen misslyckades");
    } finally {
      setBusyKey(null);
    }
  }

  async function toggleVisible(row: DocumentRow, visible: boolean) {
    setBusyKey(row.key);
    try {
      await setVisibility({
        data: {
          projectId: id,
          documentType: row.documentType,
          subcontractorId: row.subcontractorId,
          visible,
        },
      });
      await qc.invalidateQueries({ queryKey: ["project-documents", id] });
    } catch (err: any) {
      toast.error(err?.message ?? "Kunde inte ändra synlighet");
    } finally {
      setBusyKey(null);
    }
  }

  async function openFile(row: DocumentRow) {
    if (!row.documentId) return;
    try {
      const { url } = await fileUrl({ data: { projectId: id, documentId: row.documentId } });
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err: any) {
      toast.error(err?.message ?? "Kunde inte öppna dokumentet");
    }
  }

  async function downloadAll() {
    if (exporting) return;
    setExporting(true);
    try {
      const res = await exportZip({ data: { projectId: id } });
      const bytes = Uint8Array.from(atob(res.base64), (c) => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: "application/zip" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = res.filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      toast.error(err?.message ?? "Kunde inte exportera dokumenten");
    } finally {
      setExporting(false);
    }
  }

  async function onCancelAddon() {
    if (!(await askConfirm({
      title: "Säga upp tillägget?",
      description: data?.addon.periodEnd
        ? `Tillägget gäller till ${new Date(data.addon.periodEnd).toLocaleDateString("sv-SE")} och förnyas inte. Personalliggaren påverkas inte. Dokumenten kan laddas ner i 30 dagar efter avslut.`
        : "Tillägget gäller perioden ut och förnyas inte. Personalliggaren påverkas inte.",
      confirmLabel: "Säg upp tillägget",
      destructive: true,
    }))) return;
    try {
      const res = await cancelAddon({ data: { projectId: id, environment: getStripeEnvironment() } });
      if ("error" in res) throw new Error(res.error);
      toast.success(
        res.cancelAt
          ? `Tillägget avslutas ${new Date(res.cancelAt).toLocaleDateString("sv-SE")}.${data?.addon.status === "trialing" ? " Inget dras." : ""}`
          : "Tillägget avslutas vid periodens slut.",
      );
      await qc.invalidateQueries({ queryKey: ["project-documents", id] });
    } catch (err: any) {
      toast.error(err?.message ?? "Kunde inte säga upp tillägget");
    }
  }

  if (isLoading) return <p className="text-sm text-muted-foreground">Laddar…</p>;

  /* ---------------- Paywall ---------------- */
  if (data && !data.addon.active && !data.retention.locked) {
    if (nativeApp) return (
      <AppAddonLocked title="Arbetsmiljö & Dokument">
        <section>
          <h2 className="text-sm font-semibold">Arbetsmiljöplan</h2>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm">Ingen plan uppladdad</p>
            <Button type="button" size="sm" className="h-10 gap-1.5"><Upload className="h-4 w-4" />Ladda upp plan</Button>
          </div>
          <label className="mt-3 flex items-center gap-2 text-xs"><Checkbox checked={false} disabled />Visas för personal</label>
          <label className="mt-2 flex items-center gap-2 text-xs"><Checkbox checked={false} disabled />Personalen godkänner planen vid incheckning</label>
        </section>
        {[{ title: "Övriga underlag", rows: ["Riskbedömning", "Bygglov"] }, { title: "Underentreprenörer", rows: ["F-skattebevis per företag"] }].map((group) => (
          <section key={group.title} className="mt-7">
            <h2 className="text-sm font-semibold">{group.title}</h2>
            <ul className="mt-2 divide-y divide-border border-y border-border">
              {group.rows.map((label) => (
                <li key={label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 text-sm">
                  <span className="min-w-0">{label}</span>
                  <Button type="button" variant="outline" size="sm" className="h-10 shrink-0 gap-1.5"><Upload className="h-4 w-4" />Ladda upp</Button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section className="mt-7">
          <h2 className="text-sm font-semibold">Vid kontroll</h2>
          <Button type="button" variant="outline" className="mt-2 h-11 gap-1.5"><Download className="h-4 w-4" />Ladda ner godkännanderapport</Button>
        </section>
      </AppAddonLocked>
    );
    return (
      <div className="max-w-3xl">
        <p className="text-xs font-medium text-muted-foreground">Valfritt tillägg</p>
        <h1 className="mt-1 text-xl font-semibold">Arbetsmiljö & Entreprenaddagbok</h1>
        <p className="mt-2 text-sm text-muted-foreground">Arbetsmiljöplan, dokument och dagsrapporter i samma projekt.</p>
        <div className="mt-6 grid items-start gap-6 border-y border-border py-6 sm:grid-cols-[1fr_220px]">
          <div>
            <ul className="space-y-4 text-sm">
              {[
                "Låt personalen läsa och godkänna planen vid incheckning.",
                "Spara godkännanden med företag, tidpunkt och planversion.",
                "Samla underlagen och ladda ner en godkännanderapport.",
                "Entreprenaddagbok med närvaro, utförda arbeten, hinder, tre bilder per dag och PDF.",
                "Skyddsrond med checklista i mobilen och godkänt protokoll som förs in i dagboken.",
              ].map((text) => <li key={text} className="flex gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" /><span>{text}</span></li>)}
            </ul>
            {nativeApp ? <p className="mt-6 text-sm text-muted-foreground">{APP_WEB_MANAGED_TEXT}</p> : <><p className="mt-6 text-lg font-semibold">{ADDON_PRICE_LABEL}</p>
            <p className="mt-1 text-xs text-muted-foreground">Per projekt, utöver personalliggaren.</p></>}
            {nativeApp ? null : data.project.active
              ? <><Button className="mt-4 h-11 w-full sm:w-auto" onClick={() => setCheckoutOpen(true)}>Testa gratis i 14 dagar</Button><p className="mt-2 text-xs text-muted-foreground">Inget dras före {formatSwedishDate(addonFirstChargeDate())}. Säg upp innan dess så kostar det ingenting.</p></>
              : <><p className="mt-3 text-sm text-muted-foreground">Aktivera projektet först. Tillägget kan väljas i samma betalning.</p><Button asChild className="mt-3 h-11 w-full sm:w-auto"><Link to="/projects/$id" params={{ id }}>Till aktiveringen</Link></Button></>}
          </div>
          <div className="mx-auto w-full max-w-[220px] rounded-lg border border-border bg-card p-4" aria-label="Exempel på arbetsmiljöplan i mobilen">
            <div className="flex items-center gap-2 border-b border-border pb-3 text-xs font-medium text-muted-foreground"><Smartphone className="h-4 w-4" /> Vid incheckning</div>
            <FileCheck2 className="my-5 h-9 w-9 text-primary" />
            <p className="text-sm font-semibold">Arbetsmiljöplan</p>
            <div className="my-4 space-y-2" aria-hidden="true"><div className="h-1.5 w-full rounded bg-muted" /><div className="h-1.5 w-4/5 rounded bg-muted" /><div className="h-1.5 w-3/5 rounded bg-muted" /></div>
            <p className="flex items-center gap-2 border-t border-border pt-3 text-xs text-success"><Check className="h-4 w-4" /> Godkännande sparat</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild variant="ghost" size="sm" className="h-10 gap-1.5"><a href="/downloads/arbetsmiljoplan-mall.docx" download="arbetsmiljoplan-mall.docx"><Download className="h-4 w-4" /> Mall för arbetsmiljöplan (Word)</a></Button>
          <Button asChild variant="ghost" size="sm" className="h-10 gap-1.5"><Link to="/projects/$id/dagbok" params={{ id }}>Se dagens rapport i entreprenaddagboken</Link></Button>
        </div>
        <details className="mt-4 border-t border-border pt-4 text-xs text-muted-foreground">
          <summary className="cursor-pointer font-medium">{data.project.active ? "Pris, provperiod och ansvar" : "Pris och ansvar"}</summary>
          <div className="mt-3 space-y-3 leading-relaxed">
            {data.project.active && <p>Gratis i 14 dagar första gången. Första dragningen, 229 kr exkl. moms (286,25 kr inkl. moms), sker tidigast {formatSwedishDate(addonFirstChargeDate())}. Säg upp innan dess så dras inget. Du får ett påminnelsemejl några dagar innan.</p>}
            <p>Befintliga aktiva tillägg får entreprenaddagboken utan prishöjning. Ditt tidigare pris gäller tills tillägget avslutas. Vid ny aktivering gäller 229 kr/mån exkl. moms.</p>
            <p>Tillägget har eget abonnemang och kan sägas upp separat. Det avslutas också när projektets abonnemang avslutas.</p>
            <p>Godkännanderapporten är underlag vid inspektion, inte ett godkännande av planens innehåll. Ansvaret ligger hos byggherren och BAS-P/BAS-U.</p>
          </div>
        </details>
        {data.addon.status === "past_due" && <p className="mt-4 text-sm text-destructive">Betalningen för tillägget gick inte igenom. Dokumenten finns kvar och låses upp igen när betalningen är genomförd.</p>}

        <AddonCheckoutDialog projectId={id} open={checkoutOpen} onOpenChange={setCheckoutOpen} />
      </div>
    );
  }

  const sections: Array<{
    title: string;
    rows: DocumentRow[];
    subcontractors?: boolean;
    empty?: string;
  }> = [
    { title: "Övriga underlag", rows: rows.filter((r) => r.documentType === "riskbedomning" || r.documentType === "bygglov") },
    {
      title: "Underentreprenörer",
      rows: rows.filter((r) => r.documentType === "f_skattebevis"),
      subcontractors: true,
      empty:
        "Inga företag är registrerade i projektet ännu. Lägg till företagen under Företag – sedan får du en rad per företag här.",
    },
  ];

  const plan = rows.find((r) => r.documentType === "arbetsmiljoplan");

  return (
    <div className="max-w-3xl">
      <input
        ref={fileInput}
        type="file"
        accept="application/pdf,image/jpeg,image/png"
        className="hidden"
        onChange={onFileChosen}
      />

      <div>
        <h1 className="text-xl font-semibold">Arbetsmiljö & Dokument</h1>
        <p className="mt-1 text-sm text-muted-foreground">{rows.filter((r) => r.filename).length} av {rows.length} dokument uppladdade</p>
      </div>

      {readOnly && (
        <div className="mt-4 rounded-md border border-warning/30 bg-warning/10 p-4">
          <p className="font-medium">
            Projektet eller tillägget är avslutat. Dokumenten raderas automatiskt om {data?.retention.daysLeft ?? 30} dagar.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Du kan fortfarande visa och ladda ner dokumenten, men inte ladda upp eller ersätta dem.
          </p>
          <Button className="mt-3 h-11 gap-1.5" onClick={downloadAll} disabled={exporting}>
            <Download className="h-4 w-4" /> Ladda ner alla dokument
          </Button>
        </div>
      )}

      <SafetyPlanSettings projectId={id}>
        {plan && <>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-start gap-2">
              <DocumentStatus row={plan} />
              <div className="min-w-0">
                <p className="break-words text-sm font-medium">{plan.filename ?? "Ingen plan uppladdad"}</p>
                {plan.filename && <p className="mt-1 text-xs text-muted-foreground">Uppladdad {formatDate(plan.uploadedAt)}</p>}
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              {plan.filename && <Button variant="outline" size="sm" className="h-10 gap-1.5" onClick={() => openFile(plan)}><ExternalLink className="h-4 w-4" /> Visa plan</Button>}
              {!readOnly && <Button size="sm" className="h-10 gap-1.5" disabled={busyKey === plan.key} onClick={() => pickFile(plan)}>{busyKey === plan.key ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}{plan.filename ? "Byt plan" : "Ladda upp plan"}</Button>}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs text-muted-foreground"><Checkbox checked={plan.visibleToWorkers} disabled={busyKey === plan.key} onCheckedChange={(v) => toggleVisible(plan, v === true)} />Visas för personal</label>
            <Button asChild variant="link" size="sm" className="h-auto p-0 text-xs"><a href="/downloads/arbetsmiljoplan-mall.docx" download="arbetsmiljoplan-mall.docx">Ladda ner mall (Word)</a></Button>
          </div>
        </>}
      </SafetyPlanSettings>

      {sections.map((s) => (
        <section key={s.title} className="mt-7">
          <h2 className="text-sm font-semibold">{s.title}</h2>
          {s.subcontractors && s.rows.length > 0 && (
            <p className="mt-1 text-xs text-muted-foreground">
              F-skattebevis per företag.
            </p>
          )}
          <ul className="mt-2 divide-y divide-border border-y border-border">
            {s.rows.length === 0 && (
              <li className="p-4 text-sm text-muted-foreground">
                {s.empty ?? "Inget att visa ännu."}
              </li>
            )}
            {s.rows.map((row) => (
              <li
                key={row.key}
                className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <Button variant="ghost" className="h-auto min-w-0 justify-start gap-2 self-start px-0 py-1 text-left whitespace-normal hover:bg-transparent" onClick={() => setDetail(row)}>
                  <DocumentStatus row={row} />
                  <span className="min-w-0">
                    <span className="block break-words text-sm font-medium">{row.subcontractorName ?? DOC_LABELS[row.documentType]}</span>
                    <span className="mt-0.5 block text-xs font-normal text-muted-foreground">{row.filename ? `Uppladdad ${formatDate(row.uploadedAt)}` : "Inte uppladdad"}</span>
                  </span>
                </Button>
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Checkbox
                      checked={row.visibleToWorkers}
                      disabled={busyKey === row.key}
                      onCheckedChange={(v) => toggleVisible(row, v === true)}
                    />
                    Visas för personal
                  </label>
                  {!readOnly && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-10 gap-1.5"
                      disabled={busyKey === row.key}
                      onClick={() => pickFile(row)}
                    >
                      {busyKey === row.key ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                      {row.filename ? "Ersätt fil" : "Ladda upp"}
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}


      <section className="mt-8 rounded-md border border-border bg-card p-4">
        <h2 className="text-sm font-semibold">Vid kontroll</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Visa dokumenten direkt i listan ovan, eller ge inspektören en tidsbegränsad länk eller QR-kod.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <DocumentShareDialog projectId={id} variant="outline" />
          <Button variant="ghost" className="h-11 gap-1.5" onClick={downloadAll} disabled={exporting}>
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Ladda ner alla
          </Button>
        </div>
      {(data?.shares ?? []).length > 0 && (
        <details className="mt-3 border-t border-border pt-3">
          <summary className="cursor-pointer text-xs font-medium text-muted-foreground">
            Tidigare delningar ({data?.shares.length})
          </summary>
          <ul className="mt-2 divide-y divide-border">
            {(data?.shares ?? []).map((s) => (
              <li key={s.id} className="py-2 text-sm">
                <p className="font-medium">
                  {s.authorityLabel} · {s.method === "email" ? "E-post" : "QR"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {new Date(s.createdAt).toLocaleString("sv-SE")} · giltig till {formatDate(s.expiresAt)}
                  {s.recipientEmail ? ` · ${s.recipientEmail}` : ""}
                </p>
              </li>
            ))}
          </ul>
        </details>
      )}
      </section>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
        <span>
          Tillägg: {addonStatusLabel(data?.addon.status, !!data?.addon.cancelAtPeriodEnd)} · {addonBillingLabel(data?.addon.grossOre)}
          {data?.addon.periodEnd
            ? data?.addon.cancelAtPeriodEnd
              ? ` · avslutas ${formatDate(data.addon.periodEnd)}`
              : data?.addon.status === "trialing"
              ? ` · gratis till ${formatDate(data.addon.periodEnd)}`
              : ` · nästa faktura ${formatDate(data.addon.periodEnd)}`
            : ""}
        </span>
        {!data?.addon.cancelAtPeriodEnd && data?.addon.hasSubscription && (
          <Button variant="link" size="sm" className="h-auto p-0 text-xs text-muted-foreground" onClick={onCancelAddon}>
            {data?.addon.status === "trialing" ? "Säg upp under provperioden" : "Säg upp tillägget"}
          </Button>
        )}
      </div>

      {/* Detaljvy */}
      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-w-md">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {DOC_LABELS[detail.documentType]}
                  {detail.subcontractorName ? ` – ${detail.subcontractorName}` : ""}
                </DialogTitle>
                <DialogDescription>
                  {detail.filename ? "Dokumentet finns på plats." : "Inget dokument är uppladdat ännu."}
                </DialogDescription>
              </DialogHeader>

              {detail.filename ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 rounded-md border border-border bg-muted/40 p-3">
                    <FileText className="h-8 w-8 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 text-sm">
                      <p className="truncate font-medium">{detail.filename}</p>
                      <p className="text-xs text-muted-foreground">
                        {[detail.mimeType, formatBytes(detail.fileSize)].filter(Boolean).join(" · ")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Uppladdad {formatDate(detail.uploadedAt)}
                        {detail.uploadedByName ? ` av ${detail.uploadedByName}` : ""}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success">
                    <FileCheck2 className="h-3.5 w-3.5" /> Tillgänglig på plats
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <Button className="h-11 gap-1.5" onClick={() => openFile(detail)}>
                      <ExternalLink className="h-4 w-4" /> Visa
                    </Button>
                    {!readOnly && (
                      <Button variant="outline" className="h-11 gap-1.5" onClick={() => pickFile(detail)}>
                        <Upload className="h-4 w-4" /> Ersätt fil
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                !readOnly && (
                  <div>
                    <Button className="h-11 w-full gap-1.5" onClick={() => pickFile(detail)}>
                      <Upload className="h-4 w-4" /> Ladda upp dokument
                    </Button>
                    <p className="mt-2 text-center text-xs text-muted-foreground">PDF, JPG eller PNG · max 10 MB</p>
                  </div>
                )
              )}

              <div className="mt-2 rounded-md border border-border bg-muted/40 p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold">
                  <Info className="h-3.5 w-3.5" /> Om underlaget
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{DOC_WHY[detail.documentType]}</p>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

    </div>
  );
}
