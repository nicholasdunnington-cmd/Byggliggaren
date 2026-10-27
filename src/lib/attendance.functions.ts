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
    const [member, report] = await Promise.all([
      context.supabase.rpc("is_project_attendance_admin", { _user: context.userId, _project: data.projectId }),
      loadAttendance(context.supabase, data.projectId),
    ]);
    if (member.error) throw new Error("Kunde inte verifiera projektbehörigheten.");
    return { ...report, projectName: project.name, canEdit: member.data === true };
  });

export const confirmAttendanceIssue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(projectInput.extend({ fingerprint: z.string().min(1).max(4000), reason: z.string().trim().min(1).max(2000) }))
  .handler(async ({ data, context }) => {
    const member = await context.supabase.rpc("is_project_attendance_admin",{_user:context.userId,_project:data.projectId});
    if (member.error || member.data !== true) throw new Error("Endast projektadministratörer får granska projektets pass.");
    const report = await loadAttendance(context.supabase, data.projectId);
    const issue = report.issues.find(i => i.key === data.fingerprint);
    if (!issue || issue.reviewed) throw new Error("Avvikelsen har ändrats eller redan granskats. Ladda om.");
    if (issue.kind === "missing_in" || issue.kind === "missing_out") throw new Error("Komplettera den saknade stämplingen innan passet godkänns.");
    const { error } = await context.supabase.rpc("confirm_attendance_review",{_project_id:data.projectId,_fingerprint:data.fingerprint,_reason:data.reason,_expected_events:report.rows.map(r => [r.id,r.employee_id,r.type,r.ts])});
    if (error) throw new Error("Kunde inte spara granskningen. Kontrollera projektbehörigheten.");
    return { ok: true };
  });