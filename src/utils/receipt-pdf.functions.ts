import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getReceiptPdf = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { receiptId: string }) => {
    if (!/^[a-f0-9-]{36}$/i.test(data.receiptId)) throw new Error("Invalid receiptId");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { buildReceiptPdf } = await import("@/lib/receipt-pdf.server");

    const { data: receipt, error } = await supabase
      .from("receipts")
      .select("*")
      .eq("id", data.receiptId)
      .maybeSingle();

    if (error || !receipt) throw new Error("Kvitto hittades inte");

    const { data: project } = await supabase
      .from("projects")
      .select("byggherre, huvudentreprenor, address, city, org_nr, site_brand")
      .eq("id", receipt.project_id)
      .maybeSingle();

    let origin: string | null = null;
    let brand: "byggliggaren" | "pizza" | "personalloggen" = "byggliggaren";
    try {
      const url = new URL(getRequest().url);
      origin = `${url.protocol}//${url.host}`;
    } catch {
      origin = null;
    }

    if ((project as any)?.site_brand === "pizza") brand = "pizza";
    if ((project as any)?.site_brand === "personalloggen") brand = "personalloggen";
    const { bytes, filename } = await buildReceiptPdf(receipt as any, project as any, origin, brand);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return { base64: btoa(binary), filename };
  });
