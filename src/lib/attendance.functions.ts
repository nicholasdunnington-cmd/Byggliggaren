import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { loadAttendance } from "./attendance-data";
const projectInput = z.object({ projectId: z.string().uuid() });

export const getAttendanceReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(projectInput)
  .handler(async ({ data, context }) => {
    const { data: project, error } = await context.supabase.from("projects").select("id,name").eq("id", data.projectId).maybeSingle();
    if (error || !project) throw new Error("Projektet saknas eller du saknar behörighet.");
    const [member, admin, report] = await Promise.all([
      context.supabase.rpc("is_project_member", { _user: context.userId, _project: data.projectId }),
      context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" }),
      loadAttendance(context.supabase, data.projectId),
    ]);
    if (member.error || admin.error) throw new Error("Kunde inte verifiera projektbehörigheten.");
    return { ...report, projectName: project.name, canEdit: member.data === true || admin.data === true };
  });

export const confirmAttendanceIssue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(projectInput.extend({ fingerprint: z.string().min(1).max(4000), reason: z.string().trim().min(1).max(2000) }))
  .handler(async ({ data, context }) => {
    const [member,admin] = await Promise.all([
      context.supabase.rpc("is_project_member",{_user:context.userId,_project:data.projectId}),
      context.supabase.rpc("has_role",{_user_id:context.userId,_role:"admin"}),
    ]);
    if (member.error || admin.error || (member.data !== true && admin.data !== true)) throw new Error("Du saknar behörighet att granska projektets pass.");
    const report = await loadAttendance(context.supabase, data.projectId);
    const issue = report.issues.find(i => i.key === data.fingerprint);
    if (!issue || issue.reviewed) throw new Error("Avvikelsen har ändrats eller redan granskats. Ladda om.");
    if (issue.kind === "missing_in" || issue.kind === "missing_out") throw new Error("Komplettera den saknade stämplingen innan passet godkänns.");
    const { error } = await context.supabase.from("attendance_reviews").insert({ project_id: data.projectId, fingerprint: data.fingerprint, reason: data.reason, reviewed_by: context.userId });
    if (error) throw new Error("Kunde inte spara granskningen. Kontrollera projektbehörigheten.");
    return { ok: true };
  });