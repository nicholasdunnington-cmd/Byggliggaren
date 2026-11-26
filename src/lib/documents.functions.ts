import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { documentAccess } from "@/lib/document-retention";
import {
  DOCUMENT_TYPES,
  DOC_LABELS,
  SHARE_DEFAULT_DAYS,
  authorityLabel,
  type DocumentType,
} from "@/lib/documents.shared";

const UUID_RE = /^[a-f0-9-]{36}$/;

function assertUuid(value: string, label = "id") {
  if (!UUID_RE.test(value)) throw new Error(`Ogiltigt ${label}`);
}

function assertDocType(value: string): DocumentType {
  if (!DOCUMENT_TYPES.includes(value as DocumentType)) throw new Error("Ogiltig dokumenttyp");
  return value as DocumentType;
}

/** Verifierar på servern att användaren får administrera projektet. */
async function requireProjectAdmin(context: any, projectId: string) {
  const { data: allowed, error } = await context.supabase.rpc("is_project_member", {
    _user: context.userId,
    _project: projectId,
  });
  if (error) throw new Error(error.message);
  if (allowed !== true) throw new Error("Du har inte behörighet till detta projekt");

  const { admin } = await import("@/lib/documents.server");
  const sb = await admin();
  const { data: project, error: projErr } = await sb
    .from("projects")
    .select(
      "id, name, active, industry, documents_addon_active, documents_addon_status, documents_addon_period_end, documents_addon_cancel_at_period_end, documents_addon_subscription_id, documents_retention_until, documents_addon_gross_ore",
    )
    .eq("id", projectId)
    .maybeSingle();
  if (projErr || !project) throw new Error("Projektet hittades inte");
  return project as any;
}

export const getDocumentsOverview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string; environment?: "sandbox" | "live" }) => {
    assertUuid(data.projectId, "projekt");
    if (data.environment && data.environment !== "sandbox" && data.environment !== "live") throw new Error("Ogiltig betalningsmiljö");
    return data;
  })
  .handler(async ({ data, context }) => {
    const project = await requireProjectAdmin(context, data.projectId);
    const { buildDocumentRows, admin } = await import("@/lib/documents.server");
    const access = documentAccess(project);
    let grossOre: number | null = project.documents_addon_gross_ore ?? null;
    if (data.environment && project.documents_addon_subscription_id) {
      try {
        const { createStripeClient } = await import("@/lib/stripe.server");
        const subscription = await createStripeClient(data.environment).subscriptions.retrieve(project.documents_addon_subscription_id);
        const { bundledAddonItem, isBundledSubscription } = await import("@/lib/addon-bundle");
        const addonItem = isBundledSubscription(subscription) ? bundledAddonItem(subscription) : subscription.items.data[0];
        grossOre = addonItem?.price?.unit_amount ?? grossOre;
      } catch { /* Never substitute today's sales price for a customer's existing price. */ }
    }

    const addon = {
      active: project.documents_addon_active === true,
      status: (project.documents_addon_status as string | null) ?? null,
      periodEnd: (project.documents_addon_period_end as string | null) ?? null,
      cancelAtPeriodEnd: project.documents_addon_cancel_at_period_end === true,
      hasSubscription: Boolean(project.documents_addon_subscription_id),
      grossOre,
    };

    if (!access.readable) {
      // Ingen dokumentdata bakom paywallen.
      return {
        addon,
        project: { id: project.id, name: project.name, active: project.active === true, industry: (project.industry as string | null) ?? "bygg" },
        retention: { locked: false, daysLeft: null },
        rows: [],
        missingCount: 0,
        shares: [],
      };
    }

    const rows = await buildDocumentRows(data.projectId);
    const sb = await admin();
    const { data: shareRows } = await sb
      .from("document_shares")
      .select("id, authority, share_method, recipient_email, expires_at, created_at, created_by, token")
      .eq("project_id", data.projectId)
      .order("created_at", { ascending: false })
      .limit(50);

    const shares: Array<{
      id: string;
      authority: string;
      authorityLabel: string;
      method: string;
      recipientEmail: string | null;
      expiresAt: string;
      createdAt: string;
      createdByName: string | null;
      documents: string[];
      url: string;
    }> = [];

    const shareList = (shareRows ?? []) as any[];
    if (shareList.length) {
      const creatorIds = Array.from(new Set(shareList.map((s) => s.created_by).filter(Boolean)));
      const { data: profiles } = await sb.from("profiles").select("id, full_name, email").in("id", creatorIds);
      const nameMap = new Map<string, string>();
      for (const p of (profiles ?? []) as any[]) {
        nameMap.set(p.id, (p.full_name || "").trim() || (p.email || "").trim() || "Okänd");
      }
      const { data: items } = await sb
        .from("document_share_items")
        .select("share_id, document_type, subcontractor_name")
        .in(
          "share_id",
          shareList.map((s) => s.id),
        );
      const itemMap = new Map<string, string[]>();
      for (const it of (items ?? []) as any[]) {
        const label =
          DOC_LABELS[it.document_type as DocumentType] +
          (it.subcontractor_name ? ` – ${it.subcontractor_name}` : "");
        itemMap.set(it.share_id, [...(itemMap.get(it.share_id) ?? []), label]);
      }
      for (const s of shareList) {
        shares.push({
          id: s.id,
          authority: s.authority,
          authorityLabel: authorityLabel(s.authority),
          method: s.share_method,
          recipientEmail: s.recipient_email ?? null,
          expiresAt: s.expires_at,
          createdAt: s.created_at,
          createdByName: nameMap.get(s.created_by) ?? null,
          documents: itemMap.get(s.id) ?? [],
          url: `https://byggliggaren.com/kontroll/${s.token}`,
        });
      }
    }

    return {
      addon,
      project: { id: project.id, name: project.name, active: project.active === true, industry: (project.industry as string | null) ?? "bygg" },
      retention: { locked: access.locked, daysLeft: access.daysLeft },
      rows,
      missingCount: rows.filter((r) => !r.filename).length,
      shares,
    };
  });

export const getDocumentsBadge = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string }) => {
    assertUuid(data.projectId, "projekt");
    return data;
  })
  .handler(async ({ data, context }) => {
    try {
      const project = await requireProjectAdmin(context, data.projectId);
      if (project.documents_addon_active !== true) return { addonActive: false, missing: 0 };
      const { buildDocumentRows } = await import("@/lib/documents.server");
      const rows = await buildDocumentRows(data.projectId);
      return { addonActive: true, missing: rows.filter((r) => !r.filename).length };
    } catch {
      return { addonActive: false, missing: 0 };
    }
  });

export const uploadProjectDocument = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (data: {
      projectId: string;
      documentType: string;
      subcontractorId?: string | null;
      filename: string;
      mimeType: string;
      base64: string;
    }) => {
      assertUuid(data.projectId, "projekt");
      const documentType = assertDocType(data.documentType);
      if (data.subcontractorId) assertUuid(data.subcontractorId, "företag");
      if (documentType === "f_skattebevis" && !data.subcontractorId) {
        throw new Error("F-skattebevis måste kopplas till ett företag");
      }
      if (typeof data.base64 !== "string" || data.base64.length < 8) throw new Error("Filen saknas");
      if (data.base64.length > 20_000_000) throw new Error("Filen är för stor, max 10 MB");
      return {
        projectId: data.projectId,
        documentType,
        subcontractorId: data.subcontractorId ?? null,
        filename: String(data.filename ?? "").slice(0, 200),
        mimeType: String(data.mimeType ?? "").toLowerCase().slice(0, 100),
        base64: data.base64,
      };
    },
  )
  .handler(async ({ data, context }) => {
    const project = await requireProjectAdmin(context, data.projectId);
    if (project.documents_addon_active !== true) throw new Error("Dokumenttillägget är inte aktivt");
    if (project.active !== true) throw new Error("Projektet är avslutat – dokument kan inte ändras");

    const {
      admin,
      BUCKET,
      validateUpload,
      suggestedFilename,
    } = await import("@/lib/documents.server");

    const bytes = Buffer.from(data.base64, "base64");
    validateUpload({ mimeType: data.mimeType, size: bytes.byteLength });

    const sb = await admin();
    if (data.subcontractorId) {
      const { data: company } = await sb
        .from("companies")
        .select("id, project_id")
        .eq("id", data.subcontractorId)
        .maybeSingle();
      if (!company || company.project_id !== data.projectId) throw new Error("Företaget tillhör inte projektet");
    }

    const filename = suggestedFilename(data.documentType, data.mimeType, data.filename);
    const path = `${data.projectId}/${data.documentType}/${crypto.randomUUID()}-${filename}`;
    const { error: upErr } = await sb.storage.from(BUCKET).upload(path, bytes, {
      contentType: data.mimeType,
      upsert: false,
    });
    if (upErr) throw new Error(upErr.message);

    let lookup = sb
      .from("project_documents")
      .select("id, storage_path")
      .eq("project_id", data.projectId)
      .eq("document_type", data.documentType);
    lookup = data.subcontractorId
      ? lookup.eq("subcontractor_id", data.subcontractorId)
      : lookup.is("subcontractor_id", null);
    const { data: existing } = await lookup.maybeSingle();
    const current = existing as { id: string; storage_path: string | null } | null;


    const payload = {
      project_id: data.projectId,
      document_type: data.documentType,
      subcontractor_id: data.subcontractorId,
      storage_path: path,
      original_filename: filename,
      mime_type: data.mimeType,
      file_size: bytes.byteLength,
      uploaded_by: context.userId,
      uploaded_at: new Date().toISOString(),
    };

    if (current?.id) {
      const { error } = await sb.from("project_documents").update(payload).eq("id", current.id);
      if (error) throw new Error(error.message);
      // Ersätt fil: behåll den gamla filen om den ingår i en delning (snapshot).
      if (current.storage_path && current.storage_path !== path) {
        const { data: referenced } = await sb
          .from("document_share_items")
          .select("id")
          .eq("storage_path", current.storage_path)
          .limit(1);
        const { data: accepted, error: acceptanceError } = await sb.from("safety_plan_acceptances").select("id")
          .eq("project_id", data.projectId).eq("document_version", current.storage_path).limit(1);
        if (!referenced?.length && !accepted?.length && !acceptanceError) {
          await sb.storage.from(BUCKET).remove([current.storage_path]);
        }
      }
    } else {
      const { error } = await sb.from("project_documents").insert(payload);
      if (error) throw new Error(error.message);
    }

    return { ok: true, filename };
  });

export const setDocumentVisibility = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: {
    projectId: string;
    documentType: string;
    subcontractorId?: string | null;
    visible: boolean;
  }) => {
    assertUuid(data.projectId, "projekt");
    const documentType = assertDocType(data.documentType);
    if (data.subcontractorId) assertUuid(data.subcontractorId, "företag");
    return {
      projectId: data.projectId,
      documentType,
      subcontractorId: data.subcontractorId ?? null,
      visible: data.visible === true,
    };
  })
  .handler(async ({ data, context }) => {
    const project = await requireProjectAdmin(context, data.projectId);
    if (project.documents_addon_active !== true) throw new Error("Dokumenttillägget är inte aktivt");
    const { admin } = await import("@/lib/documents.server");
    const sb = await admin();

    let query = sb
      .from("project_documents")
      .select("id")
      .eq("project_id", data.projectId)
      .eq("document_type", data.documentType);
    query = data.subcontractorId
      ? query.eq("subcontractor_id", data.subcontractorId)
      : query.is("subcontractor_id", null);
    const { data: row } = await query.maybeSingle();

    if (row?.id) {
      const { error } = await sb
        .from("project_documents")
        .update({ visible_to_workers: data.visible })
        .eq("id", row.id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await sb.from("project_documents").insert({
        project_id: data.projectId,
        document_type: data.documentType,
        subcontractor_id: data.subcontractorId,
        visible_to_workers: data.visible,
      });
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

export const getDocumentFileUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string; documentId: string }) => {
    assertUuid(data.projectId, "projekt");
    assertUuid(data.documentId, "dokument");
    return data;
  })
  .handler(async ({ data, context }) => {
    const project = await requireProjectAdmin(context, data.projectId);
    if (!documentAccess(project).readable) throw new Error("Dokumentens nedladdningsperiod har löpt ut");
    const { admin, signedUrl } = await import("@/lib/documents.server");
    const sb = await admin();
    const { data: row } = await sb
      .from("project_documents")
      .select("storage_path, project_id, original_filename")
      .eq("id", data.documentId)
      .maybeSingle();
    if (!row?.storage_path || row.project_id !== data.projectId) throw new Error("Dokumentet hittades inte");
    return { url: await signedUrl(row.storage_path, 300) };
  });

export const createDocumentShare = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: {
    projectId: string;
    authority: string;
    method: "qr" | "email";
    email?: string;
    days?: number;
  }) => {
    assertUuid(data.projectId, "projekt");
    if (!["skatteverket", "arbetsmiljoverket", "ovrig"].includes(data.authority)) {
      throw new Error("Välj myndighet");
    }
    if (data.method !== "qr" && data.method !== "email") throw new Error("Ogiltigt delningssätt");
    const email = (data.email ?? "").trim().slice(0, 200);
    if (data.method === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      throw new Error("Ange en giltig e-postadress");
    }
    const days = Number(data.days ?? SHARE_DEFAULT_DAYS);
    if (!Number.isFinite(days) || days < 1 || days > 90) throw new Error("Ogiltig giltighetstid");
    return { projectId: data.projectId, authority: data.authority, method: data.method, email, days };
  })
  .handler(async ({ data, context }) => {
    const project = await requireProjectAdmin(context, data.projectId);
    if (project.documents_addon_active !== true) throw new Error("Dokumenttillägget är inte aktivt");

    const { admin, loadDocumentRecords, listSubcontractors } = await import("@/lib/documents.server");
    const sb = await admin();
    const [records, subs] = await Promise.all([
      loadDocumentRecords(data.projectId),
      listSubcontractors(data.projectId),
    ]);
    const uploaded = records.filter((r) => r.storage_path);
    if (!uploaded.length) throw new Error("Det finns inga uppladdade dokument att dela");

    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    const token = Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    const expiresAt = new Date(Date.now() + data.days * 86400000).toISOString();

    const { data: share, error: shareErr } = await sb
      .from("document_shares")
      .insert({
        project_id: data.projectId,
        created_by: context.userId,
        authority: data.authority,
        share_method: data.method,
        recipient_email: data.method === "email" ? data.email : null,
        token,
        expires_at: expiresAt,
      })
      .select("id")
      .single();
    if (shareErr) throw new Error(shareErr.message);

    const subMap = new Map(subs.map((s) => [s.id, s.name]));
    const { error: itemsErr } = await sb.from("document_share_items").insert(
      uploaded.map((r) => ({
        share_id: share.id,
        document_id: r.id,
        document_type: r.document_type,
        subcontractor_name: r.subcontractor_id ? subMap.get(r.subcontractor_id) ?? null : null,
        storage_path: r.storage_path,
        original_filename: r.original_filename,
        mime_type: r.mime_type,
        file_size: r.file_size,
      })),
    );
    if (itemsErr) throw new Error(itemsErr.message);

    const url = `https://byggliggaren.com/kontroll/${token}`;

    if (data.method === "email") {
      const { queueTemplateEmail } = await import("@/lib/queue-email.server");
      await queueTemplateEmail({
        templateName: "document-share",
        to: data.email,
        idempotencyKey: `document-share-${share.id}`,
        templateData: {
          projectName: project.name ?? "",
          authorityLabel: authorityLabel(data.authority),
          shareUrl: url,
          expiresLabel: new Date(expiresAt).toLocaleDateString("sv-SE"),
          documentCount: uploaded.length,
        },
      });
    }

    return { url, token, expiresAt, documentCount: uploaded.length };
  });

export const exportProjectDocumentsZip = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string }) => {
    assertUuid(data.projectId, "projekt");
    return data;
  })
  .handler(async ({ data, context }) => {
    const project = await requireProjectAdmin(context, data.projectId);
    if (!documentAccess(project).readable) throw new Error("Dokumentens nedladdningsperiod har löpt ut");
    const { admin, BUCKET, loadDocumentRecords, listSubcontractors } = await import(
      "@/lib/documents.server"
    );
    const sb = await admin();
    const [records, subs] = await Promise.all([
      loadDocumentRecords(data.projectId),
      listSubcontractors(data.projectId),
    ]);
    const uploaded = records.filter((r) => r.storage_path);
    if (!uploaded.length) throw new Error("Det finns inga dokument att exportera");
    const subMap = new Map(subs.map((s) => [s.id, s.name]));

    const files: Record<string, Uint8Array> = {};
    for (const r of uploaded) {
      const { data: blob, error } = await sb.storage.from(BUCKET).download(r.storage_path as string);
      if (error || !blob) continue;
      const buffer = new Uint8Array(await blob.arrayBuffer());
      const name = r.original_filename || `${DOC_LABELS[r.document_type]}.pdf`;
      const folder =
        r.document_type === "f_skattebevis"
          ? `Underentreprenörer/${(r.subcontractor_id && subMap.get(r.subcontractor_id)) || "Okänt företag"}`
          : r.document_type === "bygglov"
            ? "Övrigt"
            : "Arbetsmiljö";
      files[`Arbetsmiljö & Dokument/${folder}/${name}`] = buffer;
    }

    const { zipSync } = await import("fflate");
    const zipped = zipSync(files, { level: 6 });
    return {
      base64: Buffer.from(zipped).toString("base64"),
      filename: `obligatoriska-dokument-${(project.name ?? "projekt").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.zip`,
    };
  });
