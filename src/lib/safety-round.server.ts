import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { documentAccess } from "./document-retention";
import { localDate } from "./hours";
import { splitRole } from "./safety-roles";
import {
  deviationSaveSchema, effectiveTemplate, newRoundItems, parseParticipants, parseRoundItems, roundSaveSchema, roundSuggestions, safetyRoundDateError, settingsFromRow, settingsSchema, signBlockers, signSchema,
  type RoundItem,
} from "./safety-round";

const BUCKET = "safety-rounds";
/** worker sätts när ronden görs av en incheckad BAS-U eller ett skyddsombud utan eget konto. */
export type RoundContext = { supabase: SupabaseClient<Database>; userId: string; claims: { email?: string } & Record<string, unknown>; worker?: { employeeId: string; name: string } };
type Context = RoundContext;
const ids = z.object({ projectId: z.string().uuid() });
const roundIds = ids.extend({ roundId: z.string().uuid() });

async function projectAccess(context: Context, id: string) {
  const { data: project, error } = await context.supabase.from("projects")
    .select("id,name,address,org_nr,site_brand,industry,active,documents_addon_active,documents_retention_until,start_date,end_date").eq("id", id).single();
  if (error || !project || project.site_brand !== "byggliggaren" || (project.industry ?? "bygg") !== "bygg") throw new Error("Byggprojektet hittades inte");
  const { data: viewer } = await context.supabase.rpc("is_project_viewer", { _user: context.userId, _project: id });
  if (!viewer) throw new Error("Du har inte behörighet till skyddsronden");
  const { data: editor } = await context.supabase.rpc("is_project_attendance_admin", { _user: context.userId, _project: id });
  const access = documentAccess(project);
  return { project, access, editor: editor === true, writable: editor === true && !access.locked && access.readable };
}
async function writable(context: Context, id: string) {
  const a = await projectAccess(context, id);
  if (!a.writable) throw new Error("Skyddsronden är låst för ändringar");
  return a;
}
async function signedUrl(path: string | null) {
  if (!path) return null;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.storage.from(BUCKET).createSignedUrl(path, 600);
  return data?.signedUrl ?? null;
}
type DeviationRow = Database["public"]["Tables"]["safety_round_deviations"]["Row"];
async function deviationDto(d: DeviationRow) {
  return { id: d.id, roundId: d.round_id, itemId: d.item_id, itemLabel: d.item_label, description: d.description, action: d.action, responsible: d.responsible, dueDate: d.due_date, photoPath: d.photo, photoUrl: await signedUrl(d.photo), resolvedAt: d.resolved_at, resolvedName: d.resolved_name, createdAt: d.created_at };
}
export type SafetyDeviation = Awaited<ReturnType<typeof deviationDto>>;
type RoundRow = Database["public"]["Tables"]["safety_rounds"]["Row"];
function roundDto(r: RoundRow) {
  return { id: r.id, roundNo: r.round_no, date: r.round_date, status: r.status as "draft" | "signed", responsibleName: r.responsible_name, repName: r.rep_name, repConfirmed: r.rep_confirmed, participants: parseParticipants(r.participants), items: parseRoundItems(r.items), note: r.note, signedName: r.signed_name, signedEmail: r.signed_email, signedAt: r.signed_at, updatedAt: r.updated_at };
}
export type SafetyRound = ReturnType<typeof roundDto>;

/** Personer i projektet med rollen BAS-U eller skyddsombud, som förslag och som påminnelsemottagare. */
async function safetyPeople(context: Context, projectId: string) {
  const { data } = await context.supabase.from("employees").select("name,role,email,companies!inner(name,project_id)").eq("companies.project_id", projectId).limit(2000);
  return (data ?? []).flatMap((e) => {
    const { tags } = splitRole(e.role);
    return tags.length ? [{ name: e.name, company: e.companies?.name ?? "", tags: tags.filter((t) => t !== "BAS-P"), hasEmail: Boolean(e.email) }] : [];
  }).filter((p) => p.tags.length);
}

/** Namnförslag till protokollet från projektets personer, förra godkända ronden och den inloggade. */
async function suggestions(context: Context, projectId: string) {
  const [{ data: employees }, { data: last }, { data: me }] = await Promise.all([
    context.supabase.from("employees").select("name,role,companies!inner(name,project_id)").eq("companies.project_id", projectId).order("name").limit(2000),
    context.supabase.from("safety_rounds").select("responsible_name,rep_name,participants").eq("project_id", projectId).eq("status", "signed").order("round_no", { ascending: false }).limit(1).maybeSingle(),
    context.supabase.from("profiles").select("full_name").eq("id", context.userId).maybeSingle(),
  ]);
  return roundSuggestions({
    people: (employees ?? []).map((e) => ({ name: e.name, company: e.companies?.name ?? "", tags: splitRole(e.role).tags.filter((t) => t !== "BAS-P") })),
    last: last ? { responsibleName: last.responsible_name, repName: last.rep_name, participants: parseParticipants(last.participants) } : null,
    me: context.worker?.name ?? me?.full_name ?? "",
  });
}
const NO_SUGGESTIONS = roundSuggestions({ people: [], last: null, me: "" });

export const loadSafetyRoundsInput = ids.extend({ page: z.number().int().min(0).default(0) });
export async function loadSafetyRoundsImpl(context: RoundContext, data: z.output<typeof loadSafetyRoundsInput>) {
    const { project, access, editor, writable } = await projectAccess(context, data.projectId);
    const { data: settingsRow } = await context.supabase.from("safety_round_settings").select("*").eq("project_id", data.projectId).maybeSingle();
    const settings = settingsFromRow(settingsRow);
    const base = { project: { id: project.id, name: project.name, address: project.address, orgNr: project.org_nr, active: project.active === true }, editor, writable, readable: access.readable, daysLeft: access.daysLeft, settings, template: effectiveTemplate(settings) };
    if (!access.readable) return { ...base, draft: null, history: [], hasMore: false, open: [] as SafetyDeviation[], draftDeviations: [] as SafetyDeviation[], people: [], suggest: NO_SUGGESTIONS, lastSigned: null as string | null };
    const [draftRes, historyRes, openRes, people, suggest] = await Promise.all([
      context.supabase.from("safety_rounds").select("*").eq("project_id", data.projectId).eq("status", "draft").maybeSingle(),
      context.supabase.from("safety_rounds").select("id,round_no,round_date,signed_name,signed_at,items").eq("project_id", data.projectId).eq("status", "signed").order("round_date", { ascending: false }).order("round_no", { ascending: false }).range(data.page * 20, data.page * 20 + 20),
      context.supabase.from("safety_round_deviations").select("*").eq("project_id", data.projectId).is("resolved_at", null).order("created_at").limit(200),
      safetyPeople(context, data.projectId),
      writable ? suggestions(context, data.projectId) : NO_SUGGESTIONS,
    ]);
    if (draftRes.error || historyRes.error || openRes.error) throw new Error("Skyddsronderna kunde inte hämtas");
    const draft = draftRes.data ? roundDto(draftRes.data) : null;
    const { data: draftDevs } = draft ? await context.supabase.from("safety_round_deviations").select("*").eq("round_id", draft.id) : { data: [] as DeviationRow[] };
    const history = (historyRes.data ?? []).slice(0, 20).map((r) => {
      const items = parseRoundItems(r.items);
      return { id: r.id, roundNo: r.round_no, date: r.round_date, signedName: r.signed_name, signedAt: r.signed_at, deviations: items.filter((i) => i.status === "deviation").length, checked: items.filter((i) => i.status !== "na").length };
    });
    const open = await Promise.all((openRes.data ?? []).filter((d) => d.round_id !== draft?.id).map(deviationDto));
    return { ...base, draft, history, hasMore: (historyRes.data ?? []).length > 20, open, draftDeviations: await Promise.all((draftDevs ?? []).map(deviationDto)), people, suggest, lastSigned: history[0]?.date ?? null };
}

/** Startar en ny rond med projektets checklista; det finns högst ett utkast per projekt. */
export const startSafetyRoundInput = ids;
export async function startSafetyRoundImpl(context: RoundContext, data: z.output<typeof startSafetyRoundInput>) {
    await writable(context, data.projectId);
    const { data: existing } = await context.supabase.from("safety_rounds").select("id").eq("project_id", data.projectId).eq("status", "draft").maybeSingle();
    if (existing) return { id: existing.id };
    const { data: settingsRow } = await context.supabase.from("safety_round_settings").select("*").eq("project_id", data.projectId).maybeSingle();
    const items = newRoundItems(effectiveTemplate(settingsFromRow(settingsRow)));
    const suggest = await suggestions(context, data.projectId);
    const participants = suggest.participants;
    const { data: row, error } = await context.supabase.from("safety_rounds").insert({
      project_id: data.projectId, round_date: localDate(new Date().toISOString()), items: JSON.parse(JSON.stringify(items)), participants: JSON.parse(JSON.stringify(participants)),
      responsible_name: suggest.responsible[0] ?? "", rep_name: suggest.rep[0] ?? "", created_by: context.userId, updated_by: context.userId,
    }).select("id").single();
    if (error || !row) throw new Error("Skyddsronden kunde inte startas");
    return { id: row.id };
}

export const saveSafetyRoundInput = roundSaveSchema;
export async function saveSafetyRoundImpl(context: RoundContext, data: z.output<typeof saveSafetyRoundInput>) {
    await writable(context, data.projectId);
    const { data: existing, error: readError } = await context.supabase.from("safety_rounds").select("round_date").eq("id", data.roundId).eq("project_id", data.projectId).eq("status", "draft").maybeSingle();
    if (readError || !existing) throw new Error("Skyddsronden kunde inte hämtas");
    const dateError = safetyRoundDateError(data.date, localDate(new Date().toISOString()), existing.round_date);
    if (dateError) throw new Error(dateError);
    const ids = new Set<string>();
    for (const i of data.items) { if (ids.has(i.id)) throw new Error("Checklistan har dubbla punkter"); ids.add(i.id); }
    const { data: row, error } = await context.supabase.from("safety_rounds").update({
      round_date: data.date, responsible_name: data.responsibleName, rep_name: data.repName, participants: data.participants, items: data.items, note: data.note, updated_by: context.userId,
    }).eq("id", data.roundId).eq("project_id", data.projectId).eq("status", "draft").select("updated_at").maybeSingle();
    if (error || !row) throw new Error("Skyddsronden kunde inte sparas");
    // Punkter som inte längre är avvikelser tar med sig sin beskrivning bort.
    const keep = data.items.filter((i) => i.status === "deviation").map((i) => i.id);
    const { data: stale } = await context.supabase.from("safety_round_deviations").select("id,item_id,photo").eq("round_id", data.roundId);
    const remove = (stale ?? []).filter((d) => !keep.includes(d.item_id));
    if (remove.length) {
      await context.supabase.from("safety_round_deviations").delete().in("id", remove.map((d) => d.id));
      const photos = remove.flatMap((d) => (d.photo ? [d.photo] : []));
      if (photos.length) { const { supabaseAdmin } = await import("@/integrations/supabase/client.server"); await supabaseAdmin.storage.from(BUCKET).remove(photos); }
    }
    return { updatedAt: row.updated_at };
}

export const saveSafetyDeviationInput = deviationSaveSchema;
export async function saveSafetyDeviationImpl(context: RoundContext, data: z.output<typeof saveSafetyDeviationInput>) {
    await writable(context, data.projectId);
    const { data: round } = await context.supabase.from("safety_rounds").select("id,status,items").eq("id", data.roundId).eq("project_id", data.projectId).maybeSingle();
    if (!round || round.status !== "draft") throw new Error("Ett godkänt protokoll kan inte ändras");
    const item = parseRoundItems(round.items).find((i) => i.id === data.itemId);
    if (!item) throw new Error("Punkten finns inte i ronden. Spara ronden och försök igen.");
    const { data: existing } = await context.supabase.from("safety_round_deviations").select("id,photo").eq("round_id", data.roundId).eq("item_id", data.itemId).maybeSingle();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let photo: string | null = null; let uploaded: string | null = null;
    if (data.photo?.path) { if (data.photo.path !== existing?.photo) throw new Error("Bilden tillhör inte avvikelsen"); photo = data.photo.path; }
    else if (data.photo?.base64) {
      const bytes = Buffer.from(data.photo.base64, "base64");
      if (bytes.length > 1_000_000 || bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255) throw new Error("Bilden är inte en giltig komprimerad JPEG");
      const path = `${data.projectId}/${data.roundId}/${crypto.randomUUID()}.jpg`;
      const { error } = await supabaseAdmin.storage.from(BUCKET).upload(path, bytes, { contentType: "image/jpeg", upsert: false });
      if (error) throw new Error("Bilden kunde inte sparas");
      photo = path; uploaded = path;
    }
    const payload = { description: data.description, action: data.action, responsible: data.responsible, due_date: data.dueDate, photo, item_label: item.label };
    const result = existing
      ? await context.supabase.from("safety_round_deviations").update(payload).eq("id", existing.id).select("*").single()
      : await context.supabase.from("safety_round_deviations").insert({ ...payload, project_id: data.projectId, round_id: data.roundId, item_id: data.itemId, created_by: context.userId }).select("*").single();
    if (result.error || !result.data) { if (uploaded) await supabaseAdmin.storage.from(BUCKET).remove([uploaded]); throw new Error("Avvikelsen kunde inte sparas"); }
    if (existing?.photo && existing.photo !== photo) await supabaseAdmin.storage.from(BUCKET).remove([existing.photo]);
    return deviationDto(result.data);
}

/** Godkänner protokollet. Namnet och kontot som godkänner sparas, och protokollet låses. */
export const signSafetyRoundInput = signSchema;
export async function signSafetyRoundImpl(context: RoundContext, data: z.output<typeof signSafetyRoundInput>) {
    await writable(context, data.projectId);
    const { data: round } = await context.supabase.from("safety_rounds").select("*").eq("id", data.roundId).eq("project_id", data.projectId).maybeSingle();
    if (!round || round.status !== "draft") throw new Error("Protokollet är redan godkänt");
    const { data: devs } = await context.supabase.from("safety_round_deviations").select("item_id").eq("round_id", data.roundId);
    const blockers = signBlockers({ items: parseRoundItems(round.items), deviationItemIds: (devs ?? []).map((d) => d.item_id), responsibleName: round.responsible_name });
    if (blockers.length) throw new Error(blockers.join(". "));
    const email = typeof context.claims.email === "string" ? context.claims.email : null;
    const { error } = await context.supabase.from("safety_rounds").update(context.worker
      ? { status: "signed", signed_name: data.name, signed_email: null, signed_by: null, signed_by_employee: context.worker.employeeId, rep_confirmed: data.repConfirmed, updated_by: context.userId }
      : { status: "signed", signed_name: data.name, signed_email: email, signed_by: context.userId, rep_confirmed: data.repConfirmed, updated_by: context.userId })
      .eq("id", data.roundId).eq("status", "draft");
    if (error) throw new Error("Protokollet kunde inte godkännas");
    return { ok: true };
}

export const resolveSafetyDeviationInput = ids.extend({ deviationId: z.string().uuid(), resolved: z.boolean(), name: z.string().trim().max(120) });
export async function resolveSafetyDeviationImpl(context: RoundContext, data: z.output<typeof resolveSafetyDeviationInput>) {
    await writable(context, data.projectId);
    const { data: me } = await context.supabase.from("profiles").select("full_name,email").eq("id", context.userId).maybeSingle();
    const name = data.name || context.worker?.name || me?.full_name || me?.email || "Administratör";
    const { error } = await context.supabase.from("safety_round_deviations")
      .update(data.resolved ? { resolved_at: new Date().toISOString(), resolved_name: name } : { resolved_at: null }).eq("id", data.deviationId).eq("project_id", data.projectId);
    if (error) throw new Error("Avvikelsen kunde inte uppdateras");
    return { ok: true };
}

export const deleteSafetyDraftInput = roundIds;
export async function deleteSafetyDraftImpl(context: RoundContext, data: z.output<typeof deleteSafetyDraftInput>) {
    await writable(context, data.projectId);
    const { data: devs } = await context.supabase.from("safety_round_deviations").select("photo").eq("round_id", data.roundId);
    const { error } = await context.supabase.from("safety_rounds").delete().eq("id", data.roundId).eq("project_id", data.projectId).eq("status", "draft");
    if (error) throw new Error("Utkastet kunde inte tas bort");
    const photos = (devs ?? []).flatMap((d) => (d.photo ? [d.photo] : []));
    if (photos.length) { const { supabaseAdmin } = await import("@/integrations/supabase/client.server"); await supabaseAdmin.storage.from(BUCKET).remove(photos); }
    return { ok: true };
}

export const saveSafetySettingsInput = settingsSchema;
export async function saveSafetySettingsImpl(context: RoundContext, data: z.output<typeof saveSafetySettingsInput>) {
    await writable(context, data.projectId);
    const { error } = await context.supabase.from("safety_round_settings").upsert({
      project_id: data.projectId, reminder_enabled: data.reminderEnabled, interval_days: data.intervalDays, weekday: data.weekday, time_local: data.time,
      notify_email: data.notifyEmail, notify_app: data.notifyApp, to_admins: data.toAdmins, to_bas_u: data.toBasU, to_rep: data.toRep,
      extra_emails: [...new Set(data.extraEmails)], hidden_items: data.hiddenItems, custom_items: data.customItems, updated_by: context.userId, updated_at: new Date().toISOString(),
    });
    if (error) throw new Error("Inställningarna kunde inte sparas");
    return { ok: true };
}

/** Allt som protokollet behöver, med kortlivade bildlänkar. */
export const loadSafetyRoundReportInput = roundIds;
export async function loadSafetyRoundReportImpl(context: RoundContext, data: z.output<typeof loadSafetyRoundReportInput>) {
    const { project, access } = await projectAccess(context, data.projectId);
    if (!access.readable) throw new Error("Tillägget är inte aktivt");
    const { data: round } = await context.supabase.from("safety_rounds").select("*").eq("id", data.roundId).eq("project_id", data.projectId).maybeSingle();
    if (!round) throw new Error("Skyddsronden hittades inte");
    const { data: devs } = await context.supabase.from("safety_round_deviations").select("*").eq("round_id", data.roundId).order("created_at");
    return { project: { name: project.name, address: project.address, orgNr: project.org_nr }, round: roundDto(round), deviations: await Promise.all((devs ?? []).map(deviationDto)) };
}
export type SafetyRoundReport = Awaited<ReturnType<typeof loadSafetyRoundReportImpl>>;
export type { RoundItem };
