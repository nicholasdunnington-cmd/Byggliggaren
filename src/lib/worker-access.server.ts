import { useSession, getRequestUrl } from "@tanstack/react-start/server";
import { hasActiveWorkerAccess } from "./worker-access";

async function workerSession(projectId: string) {
  const password = process.env['WORKER_ACCESS_SESSION_SECRET'];
  if (!password) throw new Error("Arbetaråtkomst är inte konfigurerad");
  return useSession<{ employeeId?: string; checkInId?: string }>({
    name: `worker-${projectId}`, password, maxAge: 7 * 24 * 60 * 60,
    cookie: { httpOnly: true, secure: new URL(getRequestUrl()).protocol === "https:", sameSite: "lax", path: "/" },
  });
}

export async function setCheckedInSession(projectId: string, employeeId: string, checkInId: string, type: string) {
  const session = await workerSession(projectId);
  if (type === "in") await session.update({ employeeId, checkInId });
  else if (session.data.employeeId === employeeId) await session.clear();
}

export async function checkedInWorker(projectId: string, employeeId?: string) {
  const session = await workerSession(projectId);
  const id = employeeId ?? session.data.employeeId;
  if (!id || session.data.employeeId !== id) return false;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: employee, error: employeeError } = await supabaseAdmin.from("employees")
    .select("id, companies!inner(project_id)").eq("id", id).eq("companies.project_id", projectId).maybeSingle();
  if (employeeError || !employee) return false;
  const { data: latest, error } = await supabaseAdmin.from("check_ins").select("id, type")
    .eq("project_id", projectId).eq("employee_id", id)
    .order("ts", { ascending: false }).order("id", { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error("Kunde inte kontrollera incheckningen");
  return hasActiveWorkerAccess(session.data, id, latest);
}

/** Id för den som är incheckad på den här enheten, eller null. */
export async function checkedInWorkerId(projectId: string): Promise<string | null> {
  const session = await workerSession(projectId);
  const id = session.data.employeeId;
  if (!id) return null;
  return (await checkedInWorker(projectId, id)) ? id : null;
}

/** Server-only receipt, also usable after a committed switch whose response was lost. */
export async function workerSessionStamp(projectId: string) {
  const session = await workerSession(projectId);
  return { employeeId: session.data.employeeId, checkInId: session.data.checkInId };
}
