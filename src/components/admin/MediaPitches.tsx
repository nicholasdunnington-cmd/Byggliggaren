import { useState } from "react";
import { toast } from "sonner";
import { Newspaper } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MEDIA_PITCHES, type MediaPitch } from "@/lib/media-pitches";
import { mailtoHref } from "@/lib/scb-restaurants";

function PitchRow({ pitch }: { pitch: MediaPitch }) {
  const [to, setTo] = useState(pitch.to);
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to.trim());

  async function copy() {
    try {
      await navigator.clipboard.writeText(pitch.body);
      toast.success("Mejlet kopierat");
    } catch {
      toast.error("Kunde inte kopiera mejlet");
    }
  }

  return (
    <div className="border-t border-border pt-4 first:border-t-0 first:pt-0">
      <div className="min-w-0">
        <h3 className="text-sm font-semibold">{pitch.outlet}</h3>
        <p className="text-sm text-muted-foreground">{pitch.angle}</p>
      </div>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <Input
          type="email"
          inputMode="email"
          autoComplete="off"
          aria-label={`Mottagare ${pitch.outlet}`}
          value={to}
          maxLength={255}
          onChange={(e) => setTo(e.target.value)}
        />
        {valid ? (
          <Button asChild className="shrink-0">
            <a href={mailtoHref(to.trim().toLowerCase(), pitch)}>Öppna i e-postapp</a>
          </Button>
        ) : (
          <Button disabled className="shrink-0">Öppna i e-postapp</Button>
        )}
        <Button type="button" variant="outline" onClick={copy} className="shrink-0">
          Kopiera mejlet
        </Button>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Adressen kommer från{" "}
        <a href={pitch.contactPage} target="_blank" rel="noopener noreferrer" className="underline">
          tidningens kontaktsida
        </a>
        .
      </p>
      <details className="mt-2">
        <summary className="cursor-pointer text-sm text-muted-foreground">Visa mejlet</summary>
        <div className="mt-2 rounded-md border border-border bg-white p-4 text-sm text-black">
          <p className="mb-3 border-b border-border pb-2 text-muted-foreground">Ämne: {pitch.subject}</p>
          <p className="whitespace-pre-wrap break-words">{pitch.body}</p>
        </div>
      </details>
    </div>
  );
}

/** Färdiga mejl till branschmedia; skickas från adminens egen e-postapp, ett i taget. */
export function MediaPitches() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Newspaper className="h-4 w-4" /> Branschmedia
        </CardTitle>
        <CardDescription>
          Färdiga mejl med artikelförslag och önskad länk till Byggliggaren. Knappen öppnar din e-postapp
          med mottagare, ämne och text ifyllt, så att du kan läsa igenom och skicka.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {MEDIA_PITCHES.map((pitch) => (
          <PitchRow key={pitch.id} pitch={pitch} />
        ))}
      </CardContent>
    </Card>
  );
}
