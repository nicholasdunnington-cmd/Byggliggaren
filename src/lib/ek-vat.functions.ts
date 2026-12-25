import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { companyOrgNr } from "./ek-jobs";
import { ekRegisteredVat } from "./ek-vat";

export const lookupEkVat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ orgNr: z.string().max(20) }))
  .handler(async ({ data }) => {
    const orgNr = companyOrgNr(data.orgNr);
    if (!orgNr) return { status: "invalid" as const, vat: "" };
    try {
      const { lookupRegisteredCompany } = await import("./company-registry.server");
      const result = await lookupRegisteredCompany(`16${orgNr.replace(/\D/g, "")}`);
      if (!result.name || !result.vatStatus) return { status: "unknown" as const, vat: "" };
      return { status: "checked" as const, vat: ekRegisteredVat(orgNr, result.vatStatus) };
    } catch {
      return { status: "unavailable" as const, vat: "" };
    }
  });