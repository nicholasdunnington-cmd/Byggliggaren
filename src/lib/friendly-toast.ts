import { toast } from "sonner";
import { userErrorMessage } from "./user-error";

let installed = false;

/** Alla felrutor (toast.error) visar begriplig svenska i stället för tekniska fel. Adminsidorna behåller råtexten för felsökning. */
export function installFriendlyToastErrors() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const original = toast.error;
  toast.error = ((message: Parameters<typeof toast.error>[0], data?: Parameters<typeof toast.error>[1]) => {
    if (typeof message !== "string" || window.location.pathname.startsWith("/admin")) return original(message, data);
    const friendly = userErrorMessage(message);
    if (friendly !== message) console.warn("[user-error]", message);
    return original(friendly, data);
  }) as typeof toast.error;
}
