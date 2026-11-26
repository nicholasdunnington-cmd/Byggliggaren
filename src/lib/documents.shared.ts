/** Fasta dokumenttyper för tillägget "Arbetsmiljö & Dokument" (version 1). */
export type DocumentType = "arbetsmiljoplan" | "riskbedomning" | "f_skattebevis" | "bygglov";

export const DOCUMENT_TYPES: DocumentType[] = [
  "arbetsmiljoplan",
  "riskbedomning",
  "f_skattebevis",
  "bygglov",
];

export const DOC_LABELS: Record<DocumentType, string> = {
  arbetsmiljoplan: "Arbetsmiljöplan",
  riskbedomning: "Riskbedömning",
  f_skattebevis: "F-skattebevis",
  bygglov: "Bygglov/startbesked",
};

export const DOC_WHY: Record<DocumentType, string> = {
  arbetsmiljoplan:
    "Enligt AFS 2023:3 ska arbetsmiljöplanen finnas tillgänglig på arbetsplatsen och kunna visas upp vid en inspektion.",
  riskbedomning:
    "Riskbedömningen visar vilka risker som finns på arbetsplatsen och vilka åtgärder som vidtagits. Den ska kunna visas upp vid kontroll.",
  f_skattebevis:
    "F-skattebevis visar att underentreprenören är godkänd för F-skatt. Det används för att styrka att arbetet utförs av en näringsverksamhet.",
  bygglov:
    "Bygglov och startbesked visar att arbetet får utföras. Handlingarna ska kunna visas upp på arbetsplatsen vid tillsyn.",
};

export const AUTHORITIES = [
  { value: "skatteverket", label: "Skatteverket" },
  { value: "arbetsmiljoverket", label: "Arbetsmiljöverket" },
  { value: "ovrig", label: "Övrig/kommun" },
] as const;

export function authorityLabel(value: string): string {
  return AUTHORITIES.find((a) => a.value === value)?.label ?? value;
}

export const ADDON_PRICE_NET = 229;
export const ADDON_PRICE_GROSS = 286.25;
export const ADDON_PRICE_LABEL = "229 kr/mån exkl. moms (286,25 kr inkl. moms)";
export const ADDON_PRICE_LOOKUP_KEY = "byggliggaren_documents_addon_monthly_vat";

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const ALLOWED_MIME = ["application/pdf", "image/jpeg", "image/jpg", "image/png"];
export const FILE_TOO_LARGE_MESSAGE =
  "Filen är för stor, max 10 MB — prova att komprimera eller fota om i lägre upplösning.";
export const RETENTION_DAYS = 30;
export const SHARE_DEFAULT_DAYS = 7;

export type DocumentRow = {
  key: string;
  documentType: DocumentType;
  documentId: string | null;
  subcontractorId: string | null;
  subcontractorName: string | null;
  filename: string | null;
  mimeType: string | null;
  fileSize: number | null;
  uploadedAt: string | null;
  uploadedByName: string | null;
  visibleToWorkers: boolean;
};

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} kB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("sv-SE");
}
