import { getRequestHeader } from "@tanstack/react-start/server";
import { queueTemplateEmail } from "./queue-email.server";
import { CONTROL_UNLOCK_HOURS, controlRateLimited, controlSmsBody, controlState, normalizeControlPhone } from "./control-access";
import { controlPinFromSample } from "./control-pin";

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function sha256(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
function randomKey() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Länkar pekar på Byggliggarens egen adress; bara förhandsvisningen får använda sin egen värd. */
function linkOrigin() {
  const host = (getRequestHeader("x-forwarded-host") || getRequestHeader("host") || "").toLowerCase();
  if (host.startsWith("localhost")) return `http://${host}`;
  if (/^id-preview--.*\.lovable\.app$/.test(host)) return `https://${host}`;
  return "https://byggliggaren.com";
}

const REQUEST_COLS = "id, project_id, viewer_key_hash, approve_code_hash, requester_note, status, created_at, decided_at, expires_at, first_viewed_at, view_count";

async function projectByToken(token: string) {
  const db = await admin();
  const { data, error } = await db.from("projects")
    .select("id, name, address, active, site_brand, owner_id, control_contact_phone").eq("qr_token", token).maybeSingle();
  if (error) throw new Error("Projektet kunde inte hämtas");
  if (!data || data.site_brand !== "byggliggaren") return null;
  return data;
}

export async function controlProject(token: string) {
  const project = await projectByToken(token);
  if (!project) return { found: false as const };
  return { found: true as const, name: project.name, address: project.address, active: project.active === true };
}

/** Skapar en begäran och meddelar ägaren och alla accepterade administratörer. Inget ur liggaren lämnas ut här. */
export async function requestControlAccess(token: string, note: string) {
  const project = await projectByToken(token);
  if (!project) return { ok: false as const, error: "Projektet hittades inte" };
  if (!project.active) return { ok: false as const, error: "Projektet är inte aktivt. Kontakta den som ansvarar för arbetsplatsen." };
  const db = await admin();
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { data: recent, error: recentError } = await db.from("control_access_requests").select("created_at").eq("project_id", project.id).gte("created_at", since).limit(100);
  if (recentError) throw new Error("Begäran kunde inte skapas");
  if (controlRateLimited((recent ?? []).map((r) => r.created_at))) {
    return { ok: false as const, error: "Flera förfrågningar har redan skickats. Vänta en stund eller ring den som ansvarar för arbetsplatsen." };
  }
  const viewerKey = randomKey();
  const approveCode = randomKey();
  const { data: row, error } = await db.from("control_access_requests").insert({
    project_id: project.id, viewer_key_hash: await sha256(viewerKey), approve_code_hash: await sha256(approveCode), requester_note: note,
  }).select("id, created_at").single();
  if (error || !row) throw new Error("Begäran kunde inte skapas");

  const { data: members } = await db.from("project_members").select("user_id").eq("project_id", project.id).eq("role", "admin").not("accepted_at", "is", null).not("user_id", "is", null);
  const userIds = [...new Set([project.owner_id, ...(members ?? []).map((m) => m.user_id)].filter((id): id is string => Boolean(id)))];
  const { data: profiles } = userIds.length ? await db.from("profiles").select("id, email").in("id", userIds) : { data: [] as { id: string; email: string | null }[] };
  const origin = linkOrigin();
  const when = new Date(row.created_at);
  const requestedAt = `${when.toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm", day: "numeric", month: "long" })} kl. ${when.toLocaleTimeString("sv-SE", { timeZone: "Europe/Stockholm", hour: "2-digit", minute: "2-digit" })}`;
  await Promise.all(userIds.map(async (userId) => {
    const email = profiles?.find((p) => p.id === userId)?.email?.trim();
    if (email) {
      await queueTemplateEmail({
        templateName: "control-access-request", to: email, idempotencyKey: `control-access-${row.id}-${userId}`,
        templateData: { projectName: project.name, projectAddress: project.address || undefined, requestedAt, requesterNote: note || undefined, approveUrl: `${origin}/k/${row.id}?c=${approveCode}`, hours: CONTROL_UNLOCK_HOURS },
      });
    }
    const { error: noticeError } = await db.rpc("notify_user", {
      _user: userId, _project: project.id, _kind: "control_request", _title: `Kontrollbesök på ${project.name}`,
      _body: "Någon på arbetsplatsen begär att få se personalliggaren. Öppna för att låsa upp eller neka.", _url: `/k/${row.id}`,
    });
    if (noticeError) console.error("control notice failed", noticeError.message);
  }));

  const link = `${origin}/k/${row.id}`;
  return {
    ok: true as const, requestId: row.id, viewerKey, phone: project.control_contact_phone || null, notified: userIds.length,
    smsBody: controlSmsBody({ projectName: project.name, address: project.address, link }),
  };
}

async function requestRow(requestId: string) {
  const db = await admin();
  const { data, error } = await db.from("control_access_requests").select(REQUEST_COLS).eq("id", requestId).maybeSingle();
  if (error) throw new Error("Begäran kunde inte hämtas");
  return data;
}

async function viewerRow(requestId: string, viewerKey: string) {
  const row = await requestRow(requestId);
  if (!row || row.viewer_key_hash !== (await sha256(viewerKey))) return null;
  return row;
}

export async function controlViewerStatus(requestId: string, viewerKey: string) {
  const row = await viewerRow(requestId, viewerKey);
  if (!row) return { state: "expired" as const, expiresAt: null };
  return { state: controlState(row), expiresAt: row.expires_at };
}

async function allRows<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const out: T[] = [];
  for (let from = 0; from < 100_000; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) throw new Error("Personalliggaren kunde inte hämtas");
    out.push(...(data ?? []));
    if ((data ?? []).length < 1000) break;
  }
  return out;
}

/** Personalliggaren för den mobil som begärde åtkomst, och bara medan upplåsningen gäller. */
export async function controlViewerLedger(requestId: string, viewerKey: string) {
  const row = await viewerRow(requestId, viewerKey);
  if (!row || controlState(row) !== "approved") return { open: false as const };
  const db = await admin();
  const { data: project, error } = await db.from("projects")
    .select("id, name, address, city, skv_id, org_nr, byggherre, byggherre_org_nr, huvudentreprenor").eq("id", row.project_id).single();
  if (error || !project) throw new Error("Projektet kunde inte hämtas");
  const [checkIns, audits] = await Promise.all([
    allRows((from, to) => db.from("check_ins")
      .select("id, ts, type, employee_id, employees(name, role, personal_number, companies(name, org_nr))")
      .eq("project_id", row.project_id).order("ts", { ascending: false }).order("id").range(from, to)),
    allRows((from, to) => db.from("check_in_audits")
      .select("id, check_in_id, created_at, action, old_ts, old_type, new_ts, new_type, reason, edited_by")
      .eq("project_id", row.project_id).order("created_at", { ascending: true }).order("id").range(from, to)),
  ]);
  const editorIds = [...new Set(audits.map((a) => a.edited_by).filter(Boolean))];
  const { data: editors } = editorIds.length ? await db.from("profiles").select("id, full_name, email").in("id", editorIds) : { data: [] as { id: string; full_name: string | null; email: string | null }[] };
  const now = new Date().toISOString();
  await db.from("control_access_requests").update({ first_viewed_at: row.first_viewed_at ?? now, last_viewed_at: now, view_count: row.view_count + 1 }).eq("id", row.id);
  return {
    open: true as const, expiresAt: row.expires_at, project, checkIns,
    audits: audits.map(({ edited_by, ...a }) => {
      const editor = editors?.find((e) => e.id === edited_by);
      return { ...a, editor_name: editor?.full_name || editor?.email || null, editor_identity: editor?.email || null };
    }),
  };
}

async function approvalDetails(row: NonNullable<Awaited<ReturnType<typeof requestRow>>>) {
  const db = await admin();
  const { data: project } = await db.from("projects").select("name, address").eq("id", row.project_id).maybeSingle();
  return {
    allowed: true as const, requestId: row.id, projectId: row.project_id, projectName: project?.name ?? "Projektet", address: project?.address ?? "",
    createdAt: row.created_at, note: row.requester_note, state: controlState(row), expiresAt: row.expires_at, viewed: row.view_count > 0,
  };
}

/** Mejllänken bär en hemlig kod som bara mottagaren har; utan rätt kod lämnas inga uppgifter ut. */
export async function controlApprovalByCode(requestId: string, code: string) {
  const row = await requestRow(requestId);
  if (!row || row.approve_code_hash !== (await sha256(code))) return { allowed: false as const };
  return approvalDetails(row);
}

export async function controlApprovalForAdmin(requestId: string, isAdmin: (projectId: string) => Promise<boolean>) {
  const row = await requestRow(requestId);
  if (!row || !(await isAdmin(row.project_id))) return { allowed: false as const };
  return approvalDetails(row);
}

type Decision = "approve" | "deny" | "close";
async function decide(row: NonNullable<Awaited<ReturnType<typeof requestRow>>>, decision: Decision, via: "email" | "app", userId: string | null) {
  const db = await admin();
  const now = new Date();
  if (decision === "close") {
    const { error } = await db.from("control_access_requests").update({ expires_at: now.toISOString() }).eq("id", row.id).eq("status", "approved");
    if (error) throw new Error("Åtkomsten kunde inte stängas");
    return { ok: true as const };
  }
  if (controlState(row) !== "pending") return { ok: false as const, error: "Begäran är redan besvarad eller för gammal. Be kontrollanten skicka en ny." };
  const { data, error } = await db.from("control_access_requests").update({
    status: decision === "approve" ? "approved" : "denied", decided_at: now.toISOString(), decided_by: userId, decided_via: via,
    expires_at: decision === "approve" ? new Date(now.getTime() + CONTROL_UNLOCK_HOURS * 3_600_000).toISOString() : null,
  }).eq("id", row.id).eq("status", "pending").select("id").maybeSingle();
  if (error) throw new Error("Svaret kunde inte sparas");
  if (!data) return { ok: false as const, error: "Begäran är redan besvarad." };
  return { ok: true as const };
}

export async function decideControlByCode(requestId: string, code: string, decision: Decision) {
  const row = await requestRow(requestId);
  if (!row || row.approve_code_hash !== (await sha256(code))) return { ok: false as const, error: "Länken är inte giltig" };
  return decide(row, decision, "email", null);
}

export async function decideControlForAdmin(requestId: string, decision: Decision, userId: string, isAdmin: (projectId: string) => Promise<boolean>) {
  const row = await requestRow(requestId);
  if (!row || !(await isAdmin(row.project_id))) return { ok: false as const, error: "Du har inte behörighet till projektet" };
  return decide(row, decision, "app", userId);
}

export async function saveControlPhone(projectId: string, phone: string) {
  const parsed = normalizeControlPhone(phone);
  if (!parsed.ok) return { ok: false as const, error: parsed.error };
  const db = await admin();
  const { error } = await db.from("projects").update({ control_contact_phone: parsed.value }).eq("id", projectId).eq("site_brand", "byggliggaren");
  if (error) throw new Error("Numret kunde inte sparas");
  return { ok: true as const, phone: parsed.value };
}

/** Only the authenticated project manager receives the plaintext code; storage contains its hash. */
export async function issueControlPin(requestId: string, userId: string, isAdmin: (projectId: string) => Promise<boolean>) {
  const row = await requestRow(requestId);
  if (!row || !(await isAdmin(row.project_id)) || controlState(row) !== "pending") return { ok: false as const, error: "Begäran kan inte låsas upp med PIN." };
  let pin: string | null = null;
  while (pin === null) pin = controlPinFromSample(crypto.getRandomValues(new Uint16Array(1))[0] ?? -1);
  const db = await admin();
  const { data, error } = await db.rpc("issue_control_access_pin", { _request: requestId, _actor: userId, _hash: await sha256(`${requestId}:${pin}`) });
  if (error) throw new Error("PIN-koden kunde inte skapas");
  return data === true ? { ok: true as const, pin } : { ok: false as const, error: "Begäran är avslutad eller har för många PIN-försök." };
}

export async function redeemControlPin(requestId: string, viewerKey: string, pin: string) {
  const db = await admin();
  const { data, error } = await db.rpc("redeem_control_access_pin", { _request: requestId, _viewer_hash: await sha256(viewerKey), _pin_hash: await sha256(`${requestId}:${pin}`) });
  if (error) throw new Error("PIN-koden kunde inte kontrolleras");
  return data === true ? { ok: true as const } : { ok: false as const, error: "Koden är fel, har gått ut eller kan inte användas längre. Be ansvarig låsa upp via sin notis." };
}
