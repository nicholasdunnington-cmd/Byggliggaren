import { createFileRoute } from "@tanstack/react-router";

// Tillfällig sondering: vilka bytes lagras egentligen i Storage?
export const Route = createFileRoute("/api/public/skv-encoding-probe")({
  server: {
    handlers: {
      GET: async () => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const text = "Ab Entreprenör";
        const bytes = new TextEncoder().encode(text);
        const out: Record<string, unknown> = { wanted: Buffer.from(bytes).toString("hex") };

        const paths: Record<string, string> = { raw: "probe/raw.txt", blob: "probe/blob.txt" };

        const upA = await supabaseAdmin.storage
          .from("skv-exports")
          .upload(paths.raw, bytes, { contentType: "text/plain", upsert: true });
        const upB = await supabaseAdmin.storage
          .from("skv-exports")
          .upload(paths.blob, new Blob([bytes], { type: "text/plain" }), { upsert: true });
        out.uploadErrors = { raw: upA.error?.message ?? null, blob: upB.error?.message ?? null };

        const read: Record<string, unknown> = {};
        const urls: Record<string, unknown> = {};
        for (const [key, p] of Object.entries(paths)) {
          const { data: blob, error } = await supabaseAdmin.storage.from("skv-exports").download(p);
          if (error || !blob) read[key] = { error: error?.message ?? "no blob" };
          else read[key] = { hex: Buffer.from(new Uint8Array(await blob.arrayBuffer())).toString("hex") };

          const { data: signed } = await supabaseAdmin.storage
            .from("skv-exports")
            .createSignedUrl(p, 600);
          urls[key] = signed?.signedUrl ?? null;
        }
        out.serverReadBack = read;
        out.signedUrls = urls;
        return Response.json(out);
      },
    },
  },
});
