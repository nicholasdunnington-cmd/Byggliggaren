import { createFileRoute } from "@tanstack/react-router";
import { buildSkvXml, skvFilename, type SkvAudit, type SkvCheckIn, type SkvProject } from "@/lib/skv-xml";

// Tillfällig sondering: bygg XML på servern och läs tillbaka de lagrade bytesen.
export const Route = createFileRoute("/api/public/skv-encoding-probe")({
  server: {
    handlers: {
      GET: async () => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const projectId = "a1867939-4602-4ae1-a59d-fbc8f4c3054b";

        const { data: project } = await supabaseAdmin
          .from("projects")
          .select("id, name, address, city, skv_id, org_nr, byggherre, huvudentreprenor")
          .eq("id", projectId)
          .maybeSingle();

        const { data: rows } = await supabaseAdmin
          .from("check_ins")
          .select("id, ts, type, employee_id, employees(name, personal_number, companies(name, org_nr))")
          .eq("project_id", projectId)
          .order("ts", { ascending: false })
          .limit(1000);

        const xml = buildSkvXml(project as SkvProject, (rows ?? []) as SkvCheckIn[], {
          mode: "total",
          audits: [] as SkvAudit[],
        });

        const i = xml.indexOf("Entrepren");
        const slice = xml.slice(i - 4, i + 14);
        const filename = skvFilename(project as Pick<SkvProject, "skv_id">);

        const path = "probe/built.xml";
        const up = await supabaseAdmin.storage
          .from("skv-exports")
          .upload(path, new TextEncoder().encode(xml), {
            contentType: "application/xml",
            upsert: true,
          });

        const { data: signed } = await supabaseAdmin.storage
          .from("skv-exports")
          .createSignedUrl(path, 600);

        return Response.json({
          filename,
          activities: (xml.match(/<Aktivitet /g) ?? []).length,
          slice,
          sliceHex: Buffer.from(slice, "utf8").toString("hex"),
          uploadError: up.error?.message ?? null,
          url: signed?.signedUrl ?? null,
        });
      },
    },
  },
});
