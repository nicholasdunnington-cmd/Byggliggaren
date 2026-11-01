/** Single-use, path-bound scheduler credentials, minted only by the database scheduler. */
export async function authorizeScheduledHook(request: Request, path: string): Promise<Response | null> {
  const ticket = request.headers.get("x-scheduler-ticket");
  if (!ticket || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(ticket)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.rpc("consume_scheduled_hook_ticket", { _ticket: ticket, _path: path });
  if (error || data !== true) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return null;
}