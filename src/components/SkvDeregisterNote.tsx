import { SKV_DEREGISTER_TEXT, SKV_BYGG_URL } from "@/lib/skv-deregistration";

export function SkvDeregisterNote({ className = "" }: { className?: string }) {
  return (
    <span className={`block rounded-md border border-border bg-muted/50 p-3 text-sm text-foreground ${className}`}>
      <span className="font-medium">Glöm inte avanmälan.</span> {SKV_DEREGISTER_TEXT}{" "}
      <a href={SKV_BYGG_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Läs mer hos Skatteverket</a>
    </span>
  );
}
