import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ekAddressSearchInput } from "./ek-address";

export const searchEkAddresses = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(ekAddressSearchInput)
  .handler(async ({ data }) => {
    const { fetchEkAddresses } = await import("./ek-address.server");
    return fetchEkAddresses(data.query);
  });