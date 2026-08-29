// TEMPORÄR engångsimport av bokföringsmodulens data. Tas bort efter körning.
import { createFileRoute } from "@tanstack/react-router";

const GUARD = "bokforing-import-2026";
const EXPORT_URL = "https://xmddqzqwoepxigorecsb.supabase.co/functions/v1/bookkeeping-export";
const EXPORT_TOKEN = "BBDaD2N0npR1Qp4tQkYMztqwUwJEvQqZVLDMRnEuIzc";

export const Route = createFileRoute("/api/public/tmp-bokforing-import")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const url = new URL(request.url);
        if (url.searchParams.get("guard") !== GUARD) {
          return new Response("forbidden", { status: 403 });
        }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const res = await fetch(EXPORT_URL, {
          method: "POST",
          headers: { "x-export-token": EXPORT_TOKEN },
        });
        if (!res.ok) return new Response(`export failed: ${res.status}`, { status: 500 });
        const data = (await res.json()) as Record<string, any[]>;

        const report: Record<string, string> = {};
        const order: [string, string][] = [
          ["accounts", "bookkeeping_accounts"],
          ["templates", "bookkeeping_templates"],
          ["template_lines", "bookkeeping_template_lines"],
          ["vouchers", "bookkeeping_vouchers"],
          ["voucher_lines", "bookkeeping_voucher_lines"],
        ];
        for (const [key, table] of order) {
          const rows = data[key] ?? [];
          const { error } = await (supabaseAdmin as any)
            .from(table)
            .upsert(rows, { onConflict: "id" });
          report[table] = error ? `ERROR: ${error.message}` : `${rows.length} rader`;
        }

        let uploaded = 0;
        const uploadErrors: string[] = [];
        for (const att of data.attachments ?? []) {
          try {
            const file = await fetch(att.signed_url);
            if (!file.ok) throw new Error(`download ${file.status}`);
            const bytes = new Uint8Array(await file.arrayBuffer());
            const contentType = att.path.endsWith(".jpeg") || att.path.endsWith(".jpg")
              ? "image/jpeg"
              : "image/png";
            const { error } = await supabaseAdmin.storage
              .from("bookkeeping-attachments")
              .upload(att.path, bytes, { contentType, upsert: true });
            if (error) throw new Error(error.message);
            uploaded++;
          } catch (e) {
            uploadErrors.push(`${att.path}: ${(e as Error).message}`);
          }
        }

        return Response.json({ report, uploaded, uploadErrors });
      },
    },
  },
});
