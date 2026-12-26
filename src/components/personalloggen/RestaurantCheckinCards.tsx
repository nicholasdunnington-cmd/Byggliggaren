import { Link } from "@tanstack/react-router";
import { Printer, Smartphone, Tablet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CheckinQr } from "@/components/CheckinQr";
import { CheckinMethodPicker } from "@/components/personalloggen/CheckinMethodPicker";
import { projectCheckinMethod } from "@/lib/checkin-method";
import { appNotActivatedText } from "@/lib/app-identity";
import { markCheckinReady } from "@/lib/restaurant-guide-flags";

type CardProject = {
  qr_token: string;
  kiosk_key: string;
  active?: boolean | null;
  site_brand?: string | null;
  checkin_method?: string | null;
};

/**
 * Restaurangbokens översikt: de två sätten att checka in visas som jämställda kort – egen mobil (QR-skylt)
 * och gemensam surfplatta (stämpelklocka) – med valet av vad som är tillåtet direkt under.
 */
export function RestaurantCheckinCards({ projectId, project, checkinUrl, nativeApp, showMethodPicker = true }: { projectId: string; project: CardProject; checkinUrl: string; nativeApp: boolean; showMethodPicker?: boolean }) {
  const method = projectCheckinMethod(project);
  const phone = method !== "kiosk";
  const tablet = method !== "mobile";
  const card = (on: boolean) => "flex min-w-0 flex-col rounded-md border p-4 sm:p-5 " + (on ? "border-border bg-card" : "border-dashed border-border bg-muted/40");
  const badge = (on: boolean) => "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium " + (on ? "bg-success/15 text-success" : "bg-muted text-muted-foreground");

  return (
    <section aria-labelledby="checkin-ways-title" className="space-y-4">
      <div>
        <h2 id="checkin-ways-title" className="text-base font-semibold">Så checkar personalen in</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">Två sätt som fungerar var för sig eller tillsammans.</p>
      </div>
      {!project.active && (
        <p className="rounded-md bg-primary/10 px-3 py-2 text-sm text-foreground">
          {nativeApp ? appNotActivatedText("personalloggen") : "Incheckningen öppnar när verksamheten är aktiverad. Skylten kan skrivas ut redan nu."}
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <div className={card(phone)} data-testid="checkin-card-phone">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary"><Smartphone className="h-4 w-4" aria-hidden="true" /></span>
            <h3 className="min-w-0 text-sm font-semibold">Egen mobil</h3>
            <span className={badge(phone)}>{phone ? "På" : "Av"}</span>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            {phone ? "Personalen skannar QR-skylten med sin mobil, eller checkar in under Mina pass när de är inloggade. Ingen app krävs." : "Avstängt – all stämpling sker på surfplattan på plats."}
          </p>
          {phone && (
            <>
              <div className="mt-4 flex items-center gap-4">
                <div className="shrink-0 rounded-sm border border-border bg-white p-2">
                  <CheckinQr value={checkinUrl} size={104} withLogo brand="personalloggen" />
                </div>
                <a href={checkinUrl} target="_blank" rel="noopener noreferrer" className="min-w-0 break-all text-xs text-primary hover:underline">{checkinUrl}</a>
              </div>
              <Button asChild variant="outline" className="mt-4 w-full">
                <Link to="/projects/$id/print" params={{ id: projectId }} onClick={() => markCheckinReady(projectId)}><Printer className="h-4 w-4" />Skriv ut QR-skylt</Link>
              </Button>
            </>
          )}
        </div>

        <div className={card(tablet)} data-testid="checkin-card-tablet">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary"><Tablet className="h-4 w-4" aria-hidden="true" /></span>
            <h3 className="min-w-0 text-sm font-semibold">Gemensam surfplatta</h3>
            <span className={badge(tablet)}>{tablet ? "På" : "Av"}</span>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            {tablet ? "En iPad eller surfplatta i köket eller vid kassan blir stämpelklocka för alla. Personalen trycker på sitt namn – ingen egen mobil behövs." : "Avstängt – personalen checkar in med sin egen mobil."}
          </p>
          {tablet && (
            <>
              <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
                <li>Logga in på surfplattan och öppna den här sidan.</li>
                <li>Tryck på knappen nedan.</li>
                <li>Låt surfplattan stå kvar på plats.</li>
              </ol>
              <div className="mt-auto pt-4">
                <Button asChild variant="outline" className="w-full">
                  <Link to="/checkin/$token" params={{ token: project.qr_token }} search={{ kiosk: "1", k: project.kiosk_key }} target="_blank" rel="noopener noreferrer" onClick={() => markCheckinReady(projectId)}><Tablet className="h-4 w-4" />Öppna stämpelklocka</Link>
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
      {showMethodPicker && <CheckinMethodPicker projectId={projectId} project={project} />}
    </section>
  );
}
