import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { closeAppBrowser, onAppLoginReturn } from "@/lib/app-browser-login";
import { redeemAppLogin } from "@/lib/app-login.functions";

/** Appskalet: tar emot engångskoden från telefonens webbläsare och loggar in personen i appen. Gör inget i en vanlig webbläsare. */
export function AppBrowserLoginListener() {
  const redeem = useServerFn(redeemAppLogin);
  useEffect(() => onAppLoginReturn((code, verifier) => {
    void (async () => {
      await closeAppBrowser();
      try {
        const result = await redeem({ data: { code, verifier } });
        if ("error" in result) { toast.error(result.error); return; }
        const { error } = await supabase.auth.verifyOtp({ token_hash: result.tokenHash, type: "magiclink" });
        if (error) toast.error("Inloggningen kunde inte slutföras. Försök igen.");
      } catch {
        toast.error("Inloggningen kunde inte slutföras. Försök igen.");
      }
    })();
  }), [redeem]);
  return null;
}
