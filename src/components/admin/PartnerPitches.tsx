import { useState } from "react";
import { Handshake } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { TRIVEC_PITCH } from "@/lib/partner-pitches";
import { mailtoHref } from "@/lib/scb-restaurants";

export function PartnerPitches() {
  const [to, setTo] = useState(TRIVEC_PITCH.to);
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to.trim());

  async function copy() {
    try {
      await navigator.clipboard.writeText(`Ämne: ${TRIVEC_PITCH.subject}\n\n${TRIVEC_PITCH.body}`);
      toast.success("Mejlet kopierat");
    } catch {
      toast.error("Kunde inte kopiera mejlet");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Handshake className="h-4 w-4" /> Partnerskap & integrationer
        </CardTitle>
      </CardHeader>
      <CardContent>
        <h3 className="text-sm font-semibold">Trivec – Restaurangboken</h3>
        <p className="mt-1 text-sm text-muted-foreground">Samarbetsförfrågan till Alexander Bergin, partneransvarig för Sverige.</p>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <Input type="email" inputMode="email" autoComplete="off" aria-label="Mottagare Trivec" value={to} maxLength={255} onChange={(e) => setTo(e.target.value)} />
          {valid ? (
            <Button asChild className="shrink-0"><a href={mailtoHref(to.trim(), TRIVEC_PITCH)}>Öppna i e-postapp</a></Button>
          ) : (
            <Button disabled className="shrink-0">Öppna i e-postapp</Button>
          )}
          <Button type="button" variant="outline" className="shrink-0" onClick={copy}>Kopiera mejlet</Button>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Kontakt enligt <a href={TRIVEC_PITCH.contactPage} target="_blank" rel="noopener noreferrer" className="underline">partnerinformationen</a>.
        </p>
        <details className="mt-2">
          <summary className="cursor-pointer text-sm text-muted-foreground">Visa mejlet</summary>
          <div className="mt-2 rounded-md border border-border bg-background p-4 text-sm text-foreground">
            <p className="mb-3 border-b border-border pb-2 text-muted-foreground">Ämne: {TRIVEC_PITCH.subject}</p>
            <p className="whitespace-pre-wrap break-words">{TRIVEC_PITCH.body}</p>
          </div>
        </details>
      </CardContent>
    </Card>
  );
}