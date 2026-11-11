import { createFileRoute, useParams, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { SafetyPlanSettings } from "@/components/SafetyPlanSettings";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import {
  FileCheck2,
  FileWarning,
  Upload,
  Loader2,
  ExternalLink,
  ShieldCheck,
  Share2,
  Download,
  Lock,
  Info,
  FileText,
  Copy,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StripeEmbeddedCheckoutForm } from "@/components/StripeEmbeddedCheckout";
import { getStripeEnvironment } from "@/lib/stripe";
import { cancelDocumentsAddon } from "@/utils/payments.functions";
import {
  getDocumentsOverview,
  uploadProjectDocument,
  setDocumentVisibility,
  getDocumentFileUrl,
  createDocumentShare,
  exportProjectDocumentsZip,
} from "@/lib/documents.functions";
import {
  ADDON_PRICE_LABEL,
  AUTHORITIES,
  DOCUMENT_TYPES,
  DOC_LABELS,
  DOC_WHY,
  MAX_FILE_BYTES,
  FILE_TOO_LARGE_MESSAGE,
  SHARE_DEFAULT_DAYS,
  formatBytes,
  formatDate,
  type DocumentRow,
} from "@/lib/documents.shared";
import { addonFirstChargeDate, addonStatusLabel, formatSwedishDate } from "@/lib/addon-trial";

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

// Fördelarna med tillägget. Sakliga formuleringar: bevis på att planen nått ut,
// aldrig löften om utfall vid inspektion (se mem: saklig arbetsmiljömarknadsföring).
const ADDON_BENEFITS: Array<{ title: string; text: string }> = [
  {
    title: "Arbetsmiljöplanen når alla på bygget",
    text: "Planen öppnas i mobilen vid incheckningen och måste godkännas innan personen kan checka in – på svenska eller engelska.",
  },
  {
    title: "Tidsstämplat bevis per person",
    text: "Varje godkännande sparas med namn, företag, klockslag och planversion. Laddar ni upp en ny version krävs nytt godkännande.",
  },
  {
    title: "Underlag vid Arbetsmiljöverkets inspektion",
    text: "Ladda ner en godkännanderapport (PDF) som visar vilka som tagit del av den gällande planen.",
  },
  {
    title: "Alla dokument på ett ställe",
    text: "Riskbedömning, F-skattebevis per underentreprenör och bygglov – dela med myndighet via QR-kod eller e-post.",
  },
  {
    title: "Färdig mall att utgå från",
    text: "Saknar ni en arbetsmiljöplan finns en Word-mall för mindre byggen. Slipp papperspärmen i boden.",
  },
];

function AddonBenefits({ compact = false }: { compact?: boolean }) {
  return (
    <ul className={compact ? "mt-3 grid gap-2 sm:grid-cols-2" : "mt-4 space-y-3"}>
      {ADDON_BENEFITS.map((b) => (
        <li key={b.title} className="flex gap-2.5">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
          <div>
            <p className="text-sm font-medium">{b.title}</p>
            {!compact && <p className="text-sm text-muted-foreground">{b.text}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}

function SeparateActivationNote() {
  return (
    <p className="flex gap-2 rounded-md border border-primary/20 bg-primary/5 p-3 text-sm">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
      <span>
        <span className="font-medium">Kräver separat aktivering.</span> Arbetsmiljö & Dokument är ett
        valfritt tillägg med eget abonnemang ({ADDON_PRICE_LABEL} per projekt). Ditt abonnemang för
        personalliggaren påverkas inte.
      </span>
    </p>
  );
}

function StatusPill({ row }: { row: DocumentRow }) {
  if (row.filename) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success">
        <FileCheck2 className="h-3.5 w-3.5" /> Uppladdad · {formatDate(row.uploadedAt)}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive">
      <FileWarning className="h-3.5 w-3.5" /> Saknas
    </span>
  );
}

function DocumentsAdmin() {
  const { id } = useParams({ from: "/projects/$id/dokument" });
  const qc = useQueryClient();
  const load = useServerFn(getDocumentsOverview);
  const upload = useServerFn(uploadProjectDocument);
  const setVisibility = useServerFn(setDocumentVisibility);
  const fileUrl = useServerFn(getDocumentFileUrl);
  const share = useServerFn(createDocumentShare);
  const exportZip = useServerFn(exportProjectDocumentsZip);
  const cancelAddon = useServerFn(cancelDocumentsAddon);

  const { data, isLoading } = useQuery({
    queryKey: ["project-documents", id],
    queryFn: () => load({ data: { projectId: id } }),
  });

  const [detail, setDetail] = useState<DocumentRow | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [authority, setAuthority] = useState<string>("skatteverket");
  const [shareMethod, setShareMethod] = useState<"qr" | "email">("qr");
  const [shareEmail, setShareEmail] = useState("");
  const [shareDays, setShareDays] = useState(String(SHARE_DEFAULT_DAYS));
  const [shareBusy, setShareBusy] = useState(false);
  const [shareResult, setShareResult] = useState<{ url: string; expiresAt: string } | null>(null);
  const [exporting, setExporting] = useState(false);
  const fileInput = useRef<HTMLInputElement | null>(null);
  const pendingRow = useRef<DocumentRow | null>(null);

  const rows = data?.rows ?? [];
  const readOnly = data ? !data.project.active : false;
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

  async function createShare() {
    if (shareBusy) return;
    setShareBusy(true);
    try {
      const res = await share({
        data: {
          projectId: id,
          authority,
          method: shareMethod,
          email: shareEmail,
          days: Number(shareDays) || SHARE_DEFAULT_DAYS,
        },
      });
      setShareResult({ url: res.url, expiresAt: res.expiresAt });
      toast.success(shareMethod === "email" ? "Länken har skickats" : "Delningslänk skapad");
      await qc.invalidateQueries({ queryKey: ["project-documents", id] });
    } catch (err: any) {
      toast.error(err?.message ?? "Kunde inte skapa delning");
    } finally {
      setShareBusy(false);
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
    try {
      const res = await cancelAddon({ data: { projectId: id, environment: getStripeEnvironment() } });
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
  if (data && !data.addon.active) {
    return (
      <div className="max-w-xl">
        <div className="rounded-lg border border-border bg-surface p-5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground">
            <Lock className="h-3.5 w-3.5" /> Tillägg
          </span>
          <h1 className="mt-3 text-xl font-semibold">Arbetsmiljöplan och dokument i samma QR-kod</h1>
          <div className="mt-3">
            <SeparateActivationNote />
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            Samma QR-kod som personalliggaren – nu även för arbetsmiljöplanen. Så här hjälper tillägget er:
          </p>
          <AddonBenefits />
          <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Dokument som saknas i projektet
          </p>
          <ul className="mt-2 divide-y divide-border rounded-md border border-border bg-card">
            {DOCUMENT_TYPES.map((t) => (
              <li
                key={t}
                className="flex items-center justify-between gap-3 border-l-4 border-l-destructive/60 p-3"
              >
                <p className="text-sm font-medium">{DOC_LABELS[t]}</p>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive">
                  <FileWarning className="h-3.5 w-3.5" /> Saknas
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-lg font-semibold">{ADDON_PRICE_LABEL} per projekt</p>
          <Button className="mt-4 h-11 w-full sm:w-auto" onClick={() => setCheckoutOpen(true)}>
            Testa gratis i 14 dagar
          </Button>
          <p className="mt-2 text-xs text-muted-foreground">
            Gratis i 14 dagar första gången. Första dragningen, 149 kr exkl. moms (186,25 kr inkl.
            moms), sker tidigast {formatSwedishDate(addonFirstChargeDate())}. Säg upp innan dess så dras
            inget, och du får ett påminnelsemejl några dagar innan.
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            Stöd för att dokumentera att arbetsmiljöplanen nått ut till alla på arbetsplatsen, i linje
            med Arbetsmiljöverkets föreskrifter (AFS 2023:3). Innehållet i planen ansvarar byggherre och
            BAS-P/BAS-U för.
          </p>
          <a
            href="/downloads/arbetsmiljoplan-mall.docx"
            download="arbetsmiljoplan-mall.docx"
            className="mt-3 inline-block text-sm font-medium underline underline-offset-4"
          >
            Ladda ner mall för arbetsmiljöplan (Word)
          </a>
          <Button asChild variant="outline" className="mt-2 h-11 w-full gap-1.5 sm:w-auto">
            <Link to="/projects/$id/kontroll" params={{ id }}>
              <ShieldCheck className="h-4 w-4" /> Se hur kontrolläget ser ut
            </Link>
          </Button>
          {data.addon.status === "past_due" && (
            <p className="mt-3 text-sm text-destructive">
              Betalningen för tillägget gick inte igenom. Dokumenten finns kvar och låses upp igen när
              betalningen är genomförd.
            </p>
          )}
        </div>

        <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
          <DialogContent className="max-w-2xl p-0 overflow-hidden flex flex-col max-h-[90vh]">
            <DialogHeader className="px-6 pt-6 shrink-0">
              <DialogTitle>Arbetsmiljö & Dokument – {ADDON_PRICE_LABEL}</DialogTitle>
              <DialogDescription>Ditt abonnemang för personalliggaren fortsätter som vanligt. Det här är ett frivilligt tillägg för dokument och arbetsmiljöplan i samma projekt, med egen avgift som kan sägas upp när som helst.</DialogDescription>
            </DialogHeader>
            <div className="p-4 overflow-y-auto overscroll-contain flex-1">
              {checkoutOpen && <StripeEmbeddedCheckoutForm documentsAddon priceId="documents" projectId={id} />}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  const sections: Array<{
    title: string;
    rows: DocumentRow[];
    muted?: boolean;
    subcontractors?: boolean;
    empty?: string;
  }> = [
    { title: "Arbetsmiljö", rows: rows.filter((r) => r.documentType === "arbetsmiljoplan" || r.documentType === "riskbedomning") },
    {
      title: "Underentreprenörer",
      rows: rows.filter((r) => r.documentType === "f_skattebevis"),
      subcontractors: true,
      empty:
        "Inga företag är registrerade i projektet ännu. Lägg till företagen under Företag – sedan får du en rad per företag här.",
    },
    { title: "Övrigt", rows: rows.filter((r) => r.documentType === "bygglov"), muted: true },
  ];

  return (
    <div className="max-w-3xl">
      <input
        ref={fileInput}
        type="file"
        accept="application/pdf,image/jpeg,image/png"
        className="hidden"
        onChange={onFileChosen}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Arbetsmiljö & Dokument</h1>
          <p className="text-sm text-muted-foreground">
            {data?.missingCount
              ? `${data.missingCount} dokument saknas.`
              : "Alla obligatoriska dokument finns uppladdade."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="h-11 gap-1.5">
            <Link to="/projects/$id/kontroll" params={{ id }}>
              <ShieldCheck className="h-4 w-4" /> Visa vid kontroll
            </Link>
          </Button>
          <Button variant="outline" className="h-11 gap-1.5" onClick={downloadAll} disabled={exporting}>
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Ladda ner alla dokument
          </Button>
        </div>
      </div>

      {/* Tilläggets status – överst så att det framgår att tillägget aktiveras separat */}
      <section className="mt-4 rounded-md border border-border bg-surface p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground">
              Tillägg · aktiveras separat
            </span>
            <p className="mt-2 text-sm">
              Status:{" "}
              <span className="font-medium">
                {addonStatusLabel(data?.addon.status, !!data?.addon.cancelAtPeriodEnd)}
              </span>{" "}
              · {ADDON_PRICE_LABEL} per projekt
              {data?.addon.periodEnd && !data?.addon.cancelAtPeriodEnd
                ? data?.addon.status === "trialing"
                  ? ` · gratis till ${formatDate(data.addon.periodEnd)}, därefter första dragningen`
                  : ` · nästa fakturadatum ${formatDate(data.addon.periodEnd)}`
                : ""}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Eget abonnemang som faktureras separat och inte påverkar personalliggaren.
            </p>
          </div>
          {!data?.addon.cancelAtPeriodEnd && data?.addon.hasSubscription && (
            <Button variant="outline" className="h-11" onClick={onCancelAddon}>
              {data?.addon.status === "trialing" ? "Säg upp under provperioden" : "Säg upp tillägget"}
            </Button>
          )}
        </div>
        <AddonBenefits compact />
      </section>

      {readOnly && (
        <div className="mt-4 rounded-md border border-warning/30 bg-warning/10 p-4">
          <p className="font-medium">
            Projektet är avslutat. Dokumenten raderas automatiskt om {data?.retention.daysLeft ?? 30} dagar.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Du kan fortfarande visa, ladda ner och dela dokumenten, men inte ladda upp eller ersätta dem.
          </p>
          <Button className="mt-3 h-11 gap-1.5" onClick={downloadAll} disabled={exporting}>
            <Download className="h-4 w-4" /> Ladda ner alla dokument
          </Button>
        </div>
      )}

      {sections.map((s) => (
        <section key={s.title} className={s.muted ? "mt-8 opacity-90" : "mt-6"}>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{s.title}</h2>
          {s.subcontractors && s.rows.length > 0 && (
            <p className="mt-1 text-xs text-muted-foreground">
              Ett företag per rad – ladda upp eller ersätt F-skattebeviset för varje företag i projektet.
            </p>
          )}
          <ul className="mt-2 divide-y divide-border rounded-md border border-border bg-card">
            {s.rows.length === 0 && (
              <li className="p-4 text-sm text-muted-foreground">
                {s.empty ?? "Inget att visa ännu."}
              </li>
            )}
            {s.rows.map((row) => (
              <li
                key={row.key}
                className={`flex flex-col gap-2 border-l-4 p-3 sm:flex-row sm:items-center sm:justify-between ${
                  row.filename ? "border-l-success bg-success/5" : "border-l-destructive/60 bg-destructive/5"
                }`}
              >
                <button type="button" className="min-w-0 text-left" onClick={() => setDetail(row)}>
                  <p className="truncate text-sm font-medium">
                    {row.subcontractorName ? (
                      <>
                        {row.subcontractorName}
                        <span className="text-muted-foreground"> · {DOC_LABELS[row.documentType]}</span>
                      </>
                    ) : (
                      DOC_LABELS[row.documentType]
                    )}
                  </p>
                  <span className="mt-1 inline-flex">
                    <StatusPill row={row} />
                  </span>
                </button>
                <div className="flex shrink-0 items-center gap-3">
                  <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Checkbox
                      checked={row.visibleToWorkers}
                      disabled={busyKey === row.key}
                      onCheckedChange={(v) => toggleVisible(row, v === true)}
                    />
                    Synlig för arbetare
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

      <a
        href="/downloads/arbetsmiljoplan-mall.docx"
        download="arbetsmiljoplan-mall.docx"
        className="mb-3 inline-block text-sm font-medium underline underline-offset-4"
      >
        Saknar ni en arbetsmiljöplan? Ladda ner vår mall (Word)
      </a>
      <SafetyPlanSettings projectId={id} />

      {/* Delning */}
      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Delningar</h2>
          <Button
            className="h-11 gap-1.5"
            onClick={() => {
              setShareResult(null);
              setShareOpen(true);
            }}
          >
            <Share2 className="h-4 w-4" /> Dela med myndighet
          </Button>
        </div>
        <ul className="mt-2 divide-y divide-border rounded-md border border-border bg-card">
          {(data?.shares ?? []).length === 0 && (
            <li className="p-4 text-sm text-muted-foreground">Inga delningar ännu.</li>
          )}
          {(data?.shares ?? []).map((s) => (
            <li key={s.id} className="p-3 text-sm">
              <p className="font-medium">
                {s.authorityLabel} · {s.method === "email" ? "E-post" : "QR"}
              </p>
              <p className="text-xs text-muted-foreground">
                {new Date(s.createdAt).toLocaleString("sv-SE")} · av {s.createdByName ?? "okänd"} · giltig till{" "}
                {formatDate(s.expiresAt)}
                {s.recipientEmail ? ` · ${s.recipientEmail}` : ""}
              </p>
              {s.documents.length > 0 && (
                <p className="mt-1 text-xs text-muted-foreground">Ingick: {s.documents.join(", ")}</p>
              )}
            </li>
          ))}
        </ul>
      </section>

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
                  <Button className="h-12 w-full gap-1.5" onClick={() => pickFile(detail)}>
                    <Upload className="h-4 w-4" /> Ladda upp dokument (PDF, JPG eller PNG · max 10 MB)
                  </Button>
                )
              )}

              <div className="mt-2 rounded-md border border-border bg-muted/40 p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold">
                  <Info className="h-3.5 w-3.5" /> Varför krävs detta?
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{DOC_WHY[detail.documentType]}</p>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Dela med myndighet */}
      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Dela med myndighet</DialogTitle>
            <DialogDescription>
              Länken är läsbar, tidsbegränsad och visar dokumenten som de ser ut nu.
            </DialogDescription>
          </DialogHeader>

          {shareResult ? (
            <div className="space-y-3">
              <div className="flex justify-center rounded-md border border-border bg-white p-4">
                <QRCodeSVG value={shareResult.url} size={180} level="M" />
              </div>
              <p className="break-all text-xs text-muted-foreground">{shareResult.url}</p>
              <p className="text-xs text-muted-foreground">
                Giltig till och med {formatDate(shareResult.expiresAt)}.
              </p>
              <Button
                variant="outline"
                className="h-11 w-full gap-1.5"
                onClick={() => {
                  navigator.clipboard?.writeText(shareResult.url);
                  toast.success("Länken är kopierad");
                }}
              >
                <Copy className="h-4 w-4" /> Kopiera länk
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>Myndighet</Label>
                <Select value={authority} onValueChange={setAuthority}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {AUTHORITIES.map((a) => (
                      <SelectItem key={a.value} value={a.value}>
                        {a.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Delningssätt</Label>
                <Select value={shareMethod} onValueChange={(v) => setShareMethod(v as "qr" | "email")}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="qr">QR-kod på plats</SelectItem>
                    <SelectItem value="email">E-post till inspektören</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {shareMethod === "email" && (
                <div className="space-y-1.5">
                  <Label htmlFor="share-email">E-postadress</Label>
                  <Input
                    id="share-email"
                    type="email"
                    value={shareEmail}
                    onChange={(e) => setShareEmail(e.target.value)}
                    placeholder="inspektor@myndighet.se"
                  />
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="share-days">Giltighet (dagar)</Label>
                <Input
                  id="share-days"
                  type="number"
                  min={1}
                  max={90}
                  value={shareDays}
                  onChange={(e) => setShareDays(e.target.value)}
                />
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShareOpen(false)}>
              Stäng
            </Button>
            {!shareResult && (
              <Button onClick={createShare} disabled={shareBusy}>
                {shareBusy ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Share2 className="h-4 w-4 mr-1.5" />}
                Skapa delning
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
