import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, X } from "lucide-react";
import { MarketingCheck } from "@/components/MarketingCheck";
import { logNotice } from "@/lib/notice-log";
import { claimNoticeSlot } from "@/lib/notice-slot";
import { useNoticePlan } from "@/lib/use-notice-plan";

const NOTICE_ID = "ue_check";

const POINTS = [
  "Vi kollar F-skatt, konkurs, likvidation och avregistrering för varje UE med svenskt org.nr.",
  "Resultatet syns under Personer & företag. Anmärkningar visas även på översikten.",
  "Kontrollen görs när ett företag läggs till och igen varje vecka när projektet öppnas.",
];

type CardProps = {
  onCta?: () => void;
  onLater?: () => void;
  onOptout?: () => void;
  projectId?: string | null;
};

/** Själva rutan. Används både skarpt och som förhandsvisning i Admin → Notiser. */
export function UeCheckCard({ onCta, onLater, onOptout, projectId }: CardProps) {
  return (
    <div className="relative rounded-xl border border-border bg-card p-4 shadow-lg">
      <button onClick={onLater} aria-label="Stäng" className="absolute right-2 top-2 p-1.5 text-muted-foreground hover:text-foreground">
        <X className="h-4 w-4" />
      </button>
      <div className="flex items-start gap-3 pr-6">
        <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-accent/15 text-brand-accent">
          <ShieldCheck className="h-4 w-4" />
        </span>
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wide text-brand-accent">Nyhet</div>
          <div className="text-sm font-semibold leading-snug">Nu hjälper vi dig att kontrollera dina underentreprenörer</div>
        </div>
      </div>
      <ul className="mt-3 space-y-2 text-xs leading-snug text-muted-foreground">
        {POINTS.map((p) => (
          <li key={p} className="flex items-start gap-2"><MarketingCheck /><span>{p}</span></li>
        ))}
      </ul>
      <p className="mt-3 text-[11px] leading-snug text-muted-foreground">
        Uppgifterna kommer från SCB:s företagsregister, som uppdateras en gång i veckan. Kontrollera gärna F-skatten hos Skatteverket innan du betalar en faktura.
      </p>
      <div className="mt-3 flex items-center gap-2">
        {projectId ? (
          <Link
            to="/projects/$id/team"
            params={{ id: projectId }}
            onClick={onCta}
            className="inline-flex flex-1 items-center justify-center rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
          >
            Se kontrollen
          </Link>
        ) : (
          <button onClick={onCta} className="inline-flex flex-1 items-center justify-center rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90">
            Se kontrollen
          </button>
        )}
        <button onClick={onLater} className="rounded-md px-3 py-2 text-xs text-muted-foreground hover:text-foreground">
          Påminn mig senare
        </button>
      </div>
      <button onClick={onOptout} className="mt-2 w-full text-left text-[11px] text-muted-foreground underline underline-offset-2 hover:text-foreground">
        Ej intresserad
      </button>
    </div>
  );
}

/** Tidsbegränsad nyhetsruta om UE-kontrollen (Byggliggaren). När och hur ofta styrs i Admin → Notiser. */
export function UeCheckNotice({ userId }: { userId: string | null }) {
  const { data: plan } = useNoticePlan(userId);
  const qc = useQueryClient();
  const [visible, setVisible] = useState(false);
  const allowed = !!plan?.notices.ue_check?.show && !!plan.ueProjectId;
  const projectId = plan?.ueProjectId ?? null;

  useEffect(() => {
    if (!allowed) return;
    // Före övriga popuper (prioritet), men inte direkt när sidan laddas.
    const t = setTimeout(() => {
      if (!claimNoticeSlot(NOTICE_ID)) return;
      setVisible(true);
      logNotice(NOTICE_ID, "shown", projectId);
    }, 600);
    return () => clearTimeout(t);
  }, [allowed, projectId]);

  function respond(event: "cta" | "later" | "optout") {
    logNotice(NOTICE_ID, event, projectId);
    setVisible(false);
    void qc.invalidateQueries({ queryKey: ["notice-plan"] });
  }

  if (!visible) return null;
  return (
    <div role="dialog" aria-label="Nyhet: kontroll av underentreprenörer" className="no-print fixed inset-x-3 bottom-3 z-50 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-[380px] animate-in fade-in slide-in-from-bottom-4 duration-500">
      <UeCheckCard projectId={projectId} onCta={() => respond("cta")} onLater={() => respond("later")} onOptout={() => respond("optout")} />
    </div>
  );
}
