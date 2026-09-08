import { createServerFn } from "@tanstack/react-start";
import { DOC_LABELS, type DocumentType } from "@/lib/documents.shared";

const TOKEN_RE = /^[A-Za-z0-9_-]{8,128}$/;
const UUID_RE = /^[a-f0-9-]{36}$/;

async function sbAdmin() {
  const { admin } = await import("@/lib/documents.server");
  return admin();
}

/** Löser projekt via QR-token och kontrollerar att arbetaren är instämplad. */
async function resolveCheckedInWorker(token: string, employeeId: string) {
  const sb = await sbAdmin();
  const { data: project } = await sb
    .from("projects")
    .select("id, name, documents_addon_active")
    .eq("qr_token", token)
    .maybeSingle();
  if (!project) throw new Error("Projektet hittades inte");

  const { data: emp } = await sb
    .from("employees")
    .select("id, companies!inner(project_id)")
    .eq("id", employeeId)
    .maybeSingle();
  if (!emp || (emp.companies as any)?.project_id !== project.id) {
    throw new Error("Du tillhör inte detta projekt");
  }

  const { data: last } = await sb
    .from("check_ins")
    .select("type")
    .eq("employee_id", employeeId)
    .eq("project_id", project.id)
    .order("ts", { ascending: false })
    .limit(1)
    .maybeSingle();

  return { project, checkedIn: last?.type === "in" };
}

async function visibleRows(projectId: string) {
  const { loadDocumentRecords, listSubcontractors } = await import("@/lib/documents.server");
  const [records, subs] = await Promise.all([loadDocumentRecords(projectId), listSubcontractors(projectId)]);
  const subMap = new Map(subs.map((s) => [s.id, s.name]));
  return records
    .filter((r) => r.visible_to_workers === true)
    .map((r) => ({
      id: r.id,
      label:
        DOC_LABELS[r.document_type as DocumentType] +
        (r.subcontractor_id ? ` – ${subMap.get(r.subcontractor_id) ?? "Företag"}` : ""),
      hasFile: Boolean(r.storage_path),
      filename: r.original_filename,
      uploadedAt: r.uploaded_at,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, "sv"));
}

export const getWorkerDocumentsAvailability = createServerFn({ method: "POST" })
  .inputValidator((data: { token: string; employeeId: string }) => {
    if (!TOKEN_RE.test(data.token)) throw new Error("Ogiltig token");
    if (!UUID_RE.test(data.employeeId)) throw new Error("Ogiltigt id");
    return data;
  })
  .handler(async ({ data }) => {
    try {
      const { project, checkedIn } = await resolveCheckedInWorker(data.token, data.employeeId);
      if (project.documents_addon_active !== true || !checkedIn) return { show: false };
      const rows = await visibleRows(project.id);
      return { show: rows.length > 0 };
    } catch {
      return { show: false };
    }
  });

export const getWorkerDocuments = createServerFn({ method: "POST" })
  .inputValidator((data: { token: string; employeeId: string }) => {
    if (!TOKEN_RE.test(data.token)) throw new Error("Ogiltig token");
    if (!UUID_RE.test(data.employeeId)) throw new Error("Ogiltigt id");
    return data;
  })
  .handler(async ({ data }) => {
    const { project, checkedIn } = await resolveCheckedInWorker(data.token, data.employeeId);
    if (project.documents_addon_active !== true) {
      return { allowed: false as const, reason: "inactive" as const, projectName: project.name, rows: [] };
    }
    if (!checkedIn) {
      return { allowed: false as const, reason: "not_checked_in" as const, projectName: project.name, rows: [] };
    }
    return {
      allowed: true as const,
      reason: null,
      projectName: project.name as string,
      rows: await visibleRows(project.id),
    };
  });

export const getWorkerDocumentUrl = createServerFn({ method: "POST" })
  .inputValidator((data: { token: string; employeeId: string; documentId: string }) => {
    if (!TOKEN_RE.test(data.token)) throw new Error("Ogiltig token");
    if (!UUID_RE.test(data.employeeId)) throw new Error("Ogiltigt id");
    if (!UUID_RE.test(data.documentId)) throw new Error("Ogiltigt dokument");
    return data;
  })
  .handler(async ({ data }) => {
    const { project, checkedIn } = await resolveCheckedInWorker(data.token, data.employeeId);
    if (project.documents_addon_active !== true || !checkedIn) throw new Error("Ingen åtkomst");
    const sb = await sbAdmin();
    const { data: row } = await sb
      .from("project_documents")
      .select("storage_path, project_id, visible_to_workers")
      .eq("id", data.documentId)
      .maybeSingle();
    if (!row?.storage_path || row.project_id !== project.id || row.visible_to_workers !== true) {
      throw new Error("Dokumentet är inte tillgängligt");
    }
    const { signedUrl } = await import("@/lib/documents.server");
    return { url: await signedUrl(row.storage_path, 300) };
  });

/* ---------- Inspektörsläge via tidsbegränsad delningslänk ---------- */

async function resolveShare(token: string) {
  const sb = await sbAdmin();
  const { data: share } = await sb
    .from("document_shares")
    .select("id, project_id, authority, expires_at, created_at")
    .eq("token", token)
    .maybeSingle();
  if (!share) throw new Error("Länken finns inte");
  if (new Date(share.expires_at).getTime() < Date.now()) throw new Error("Länken har gått ut");
  return share as any;
}

export const getSharedDocuments = createServerFn({ method: "POST" })
  .inputValidator((data: { token: string }) => {
    if (!/^[a-f0-9]{32,64}$/.test(data.token)) throw new Error("Ogiltig länk");
    return data;
  })
  .handler(async ({ data }) => {
    const share = await resolveShare(data.token);
    const sb = await sbAdmin();
    const [{ data: project }, { data: items }] = await Promise.all([
      sb.from("projects").select("name, address").eq("id", share.project_id).maybeSingle(),
      sb
        .from("document_share_items")
        .select("id, document_type, subcontractor_name, original_filename, mime_type, file_size")
        .eq("share_id", share.id),
    ]);
    const { authorityLabel } = await import("@/lib/documents.shared");
    return {
      projectName: (project?.name as string) ?? "",
      projectAddress: (project?.address as string) ?? "",
      authority: authorityLabel(share.authority),
      expiresAt: share.expires_at as string,
      sharedAt: share.created_at as string,
      items: ((items ?? []) as any[]).map((it) => ({
        id: it.id as string,
        documentType: it.document_type as DocumentType,
        label:
          DOC_LABELS[it.document_type as DocumentType] +
          (it.subcontractor_name ? ` – ${it.subcontractor_name}` : ""),
        filename: (it.original_filename as string) ?? "",
        mimeType: (it.mime_type as string) ?? "",
        fileSize: (it.file_size as number) ?? null,
      })),
    };
  });

export const getSharedDocumentUrl = createServerFn({ method: "POST" })
  .inputValidator((data: { token: string; itemId: string }) => {
    if (!/^[a-f0-9]{32,64}$/.test(data.token)) throw new Error("Ogiltig länk");
    if (!UUID_RE.test(data.itemId)) throw new Error("Ogiltigt dokument");
    return data;
  })
  .handler(async ({ data }) => {
    const share = await resolveShare(data.token);
    const sb = await sbAdmin();
    const { data: item } = await sb
      .from("document_share_items")
      .select("storage_path, share_id")
      .eq("id", data.itemId)
      .maybeSingle();
    if (!item || item.share_id !== share.id) throw new Error("Dokumentet hittades inte");
    const { signedUrl } = await import("@/lib/documents.server");
    return { url: await signedUrl(item.storage_path as string, 300) };
  });
