import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { checkCouponCode } from "@/lib/coupons.functions";
import { Loader2, TicketPercent, Check, X } from "lucide-react";

interface Props {
  applied: { code: string; percent: number; trialDays?: number; addonNet?: number } | null;
  onApply: (coupon: { code: string; percent: number; trialDays?: number; addonNet?: number } | null) => void;
  /** Tilläggsköp: bara koder som sänker tilläggets pris godtas. */
  addonOnly?: boolean;
}

export function CouponBox({ applied, onApply, addonOnly }: Props) {
  const check = useServerFn(checkCouponCode);
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (busy || !code.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await check({ data: { code } });
      if (res.valid && addonOnly && !res.addonNet) {
        setError("Koden gäller inte för tillägget.");
      } else if (res.valid) {
        onApply({ code: res.code, percent: res.percent, trialDays: res.trialDays, addonNet: res.addonNet });
        setOpen(false);
      } else {
        setError("Koden är inte giltig.");
      }
    } catch {
      setError("Kunde inte kontrollera koden.");
    } finally {
      setBusy(false);
    }
  }

  if (applied) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm">
        <span className="flex items-center gap-2 text-foreground">
          <Check className="h-4 w-4 text-success" />
          Kupong <span className="font-mono">{applied.code}</span>
          {applied.addonNet
            ? ` · tillägget ${applied.addonNet} kr/mån exkl. moms löpande`
            : applied.trialDays
            ? ` · ${applied.trialDays} dagar gratis – inget dras förrän perioden tar slut`
            : ` · −${applied.percent}% första månaden`}
        </span>
        <button
          type="button"
          onClick={() => { onApply(null); setCode(""); }}
          className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
        >
          <X className="h-3.5 w-3.5" /> Ta bort
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
      >
        <TicketPercent className="h-3.5 w-3.5" />
        Har du en kupong?
      </button>
    );
  }

  return (
    <div className="rounded-md border border-border bg-surface p-3">
      <label htmlFor="coupon-code" className="text-xs text-muted-foreground">
        Kupongkod
      </label>
      <div className="mt-1 flex gap-2">
        <input
          id="coupon-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void submit(); } }}
          placeholder="Ange kod"
          autoComplete="off"
          className="h-9 flex-1 min-w-0 rounded-sm border border-border bg-background px-2 text-base sm:text-sm"
        />
        <button
          type="button"
          onClick={submit}
          disabled={busy}
          className="h-9 px-3 rounded-sm bg-primary text-primary-foreground text-sm font-medium disabled:opacity-60 inline-flex items-center gap-1.5"
        >
          {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Använd
        </button>
      </div>
      {error && <p className="mt-1.5 text-xs text-destructive">{error}</p>}
      <p className="mt-1.5 text-xs text-muted-foreground">
        Rabattkoder gäller första månaden. Provkoder ger gratis dagar – därefter ordinarie pris.
      </p>
    </div>
  );
}
