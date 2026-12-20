import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { brfSearchNames, ekBrfSearchInput, ekBrfSuggestions, type EkBrfSuggestion } from "./ek-brf";

/** Housing cooperatives by name from SCB's company register; only the typed name is sent there. */
export const searchEkBrf = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(ekBrfSearchInput)
  .handler(async ({ data }) => {
    const names = brfSearchNames(data.query);
    if (names.length === 0) return { status: "ok" as const, suggestions: [] as EkBrfSuggestion[] };
    const { searchBrfRegister } = await import("./ek-brf.server");
    const answers = await searchBrfRegister(names);
    if (!answers) return { status: "unavailable" as const, suggestions: [] as EkBrfSuggestion[] };
    return { status: "ok" as const, suggestions: ekBrfSuggestions(answers, data.near ?? "") };
  });
