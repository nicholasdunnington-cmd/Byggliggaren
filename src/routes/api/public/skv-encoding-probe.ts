import { createFileRoute } from "@tanstack/react-router";

// Tillfällig sondering: hur ser inbäddade värden ut när de läses på servern?
export const Route = createFileRoute("/api/public/skv-encoding-probe")({
  server: {
    handlers: {
      GET: async () => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const projectId = "a1867939-4602-4ae1-a59d-fbc8f4c3054b";

        const flat = await supabaseAdmin
          .from("companies")
          .select("name")
          .eq("project_id", projectId)
          .limit(3);

        const embedded = await supabaseAdmin
          .from("check_ins")
          .select("id, employees(name, personal_number, companies(name, org_nr))")
          .eq("project_id", projectId)
          .limit(3);

        const hex = (s: unknown) =>
          Buffer.from(String(s ?? ""), "utf8").toString("hex");

        return Response.json({
          flat: (flat.data as any[] | null)?.map((r) => ({ name: r.name, hex: hex(r.name) })) ?? null,
          flatError: flat.error?.message ?? null,
          embedded:
            (embedded.data as any[] | null)?.map((r) => ({
              company: r.employees?.companies?.name ?? null,
              companyHex: hex(r.employees?.companies?.name),
              person: r.employees?.name ?? null,
              personHex: hex(r.employees?.name),
            })) ?? null,
          embeddedError: embedded.error?.message ?? null,
        });
      },
    },
  },
});
