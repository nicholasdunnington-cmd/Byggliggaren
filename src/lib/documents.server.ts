import {
  ALLOWED_MIME,
  DOC_LABELS,
  MAX_FILE_BYTES,
  FILE_TOO_LARGE_MESSAGE,
  RETENTION_DAYS,
  type DocumentRow,
  type DocumentType,
} from "@/lib/documents.shared";

export const BUCKET = "project-documents";

export async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as any;
}

/** Underentreprenörer = företag i projektet som inte är byggherre/huvudentreprenör. */
export async function listSubcontractors(projectId: string) {
  const sb = await admin();
  const { data, error } = await sb
    .from("companies")
    .select("id, name, type")
    .eq("project_id", projectId)
    .order("name");
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Array<{ id: string; name: string; type: string | null }>;
  const filtered = rows.filter((c) => {
    const t = (c.type ?? "").toLowerCase();
    return t !== "huvud" && t !== "byggherre" && t !== "main";
  });
  return filtered.length ? filtered : rows;
}

export type ProjectDocRecord = {
  id: string;
  project_id: string;
  document_type: DocumentType;
  subcontractor_id: string | null;
  storage_path: string | null;
  original_filename: string | null;
  mime_type: string | null;
  file_size: number | null;
  uploaded_by: string | null;
  uploaded_at: string | null;
  visible_to_workers: boolean;
};

export async function loadDocumentRecords(projectId: string): Promise<ProjectDocRecord[]> {
  const sb = await admin();
  const { data, error } = await sb.from("project_documents").select("*").eq("project_id", projectId);
  if (error) throw new Error(error.message);
  return (data ?? []) as ProjectDocRecord[];
}

async function uploaderNames(ids: string[]): Promise<Map<string, string>> {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  if (!unique.length) return new Map();
  const sb = await admin();
  const { data } = await sb.from("profiles").select("id, full_name, email").in("id", unique);
  const map = new Map<string, string>();
  for (const p of (data ?? []) as Array<{ id: string; full_name: string | null; email: string | null }>) {
    map.set(p.id, (p.full_name || "").trim() || (p.email || "").trim() || "Okänd");
  }
  return map;
}

/** Bygger de fasta dokumentraderna (inkl. en F-skattebevisrad per UE). */
export async function buildDocumentRows(projectId: string): Promise<DocumentRow[]> {
  const [subs, records] = await Promise.all([listSubcontractors(projectId), loadDocumentRecords(projectId)]);
  const names = await uploaderNames(records.map((r) => r.uploaded_by ?? ""));

  const find = (type: DocumentType, subId: string | null) =>
    records.find((r) => r.document_type === type && (r.subcontractor_id ?? null) === subId) ?? null;

  const toRow = (type: DocumentType, subId: string | null, subName: string | null): DocumentRow => {
    const rec = find(type, subId);
    return {
      key: `${type}:${subId ?? "-"}`,
      documentType: type,
      documentId: rec?.id ?? null,
      subcontractorId: subId,
      subcontractorName: subName,
      filename: rec?.storage_path ? rec.original_filename : null,
      mimeType: rec?.mime_type ?? null,
      fileSize: rec?.file_size ?? null,
      uploadedAt: rec?.storage_path ? rec.uploaded_at : null,
      uploadedByName: rec?.uploaded_by ? names.get(rec.uploaded_by) ?? null : null,
      visibleToWorkers: rec?.visible_to_workers === true,
    };
  };

  return [
    toRow("arbetsmiljoplan", null, null),
    toRow("riskbedomning", null, null),
    ...subs.map((s) => toRow("f_skattebevis", s.id, s.name)),
    toRow("bygglov", null, null),
  ];
}

export function validateUpload(input: { mimeType: string; size: number }) {
  if (!ALLOWED_MIME.includes(input.mimeType.toLowerCase())) {
    throw new Error("Filtypen stöds inte. Ladda upp PDF, JPG eller PNG.");
  }
  if (input.size > MAX_FILE_BYTES) throw new Error(FILE_TOO_LARGE_MESSAGE);
  if (input.size <= 0) throw new Error("Filen är tom.");
}

export function sanitizeFilename(name: string): string {
  const cleaned = name.replace(/[^\p{L}\p{N}._ -]/gu, "_").trim();
  return (cleaned || "dokument").slice(0, 120);
}

export function suggestedFilename(type: DocumentType, mimeType: string, original: string | null): string {
  const ext = mimeType === "application/pdf" ? "pdf" : mimeType === "image/png" ? "png" : "jpg";
  const base = DOC_LABELS[type].replace(/[\\/]/g, "-");
  const fromOriginal = original && /\.[a-z0-9]{2,4}$/i.test(original) ? original : `${base}.${ext}`;
  return sanitizeFilename(fromOriginal);
}

export async function signedUrl(path: string, seconds = 300, download?: string) {
  const sb = await admin();
  const { data, error } = await sb.storage
    .from(BUCKET)
    .createSignedUrl(path, seconds, download ? { download } : undefined);
  if (error || !data?.signedUrl) throw new Error("Kunde inte hämta filen");
  return data.signedUrl as string;
}

export function retentionInfo(project: {
  active: boolean;
  documents_retention_until: string | null;
}): { locked: boolean; daysLeft: number | null } {
  if (project.active) return { locked: false, daysLeft: null };
  const until = project.documents_retention_until
    ? new Date(project.documents_retention_until).getTime()
    : null;
  const days = until ? Math.max(0, Math.ceil((until - Date.now()) / 86400000)) : RETENTION_DAYS;
  return { locked: true, daysLeft: days };
}
