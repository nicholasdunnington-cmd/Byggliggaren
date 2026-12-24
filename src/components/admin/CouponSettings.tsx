import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { adminListCoupons, adminSaveCoupons, adminCouponStats } from "@/lib/coupons.functions";
import { toast } from "sonner";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CAMPAIGN_SITES, campaignSites, type CouponCampaign } from "@/lib/coupon-campaign";

type Row = CouponCampaign;

export function CouponSettings() {
  const list = useServerFn(adminListCoupons);
  const save = useServerFn(adminSaveCoupons);
  const statsFn = useServerFn(adminCouponStats);
  const { data, isLoading } = useQuery({ queryKey: ["admin", "coupons"], queryFn: () => list({}) });
  const { data: stats } = useQuery({ queryKey: ["admin", "coupon-stats"], queryFn: () => statsFn({}) });
  const [rows, setRows] = useState<Row[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) setRows(data as Row[]);
  }, [data]);

  function update(i: number, patch: Partial<Row>) {
    setRows((r) => r.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));
  }

  async function onSave() {
    setSaving(true);
    try {
      const saved = await save({ data: { list: rows } });
      setRows(saved as Row[]);
      toast.success("Kuponger sparade");
    } catch (e: any) {
      toast.error(e?.message ?? "Kunde inte spara");
    } finally {
      setSaving(false);
    }
  }

  const statMap = new Map((stats ?? []).map((s: any) => [s.code, s]));

  return (
    <div className="border border-border rounded-md bg-card p-4 space-y-3">
      <div>
        <h2 className="text-sm font-semibold">Kuponger</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Rabatt i procent gäller första månaden. Provdagar ger gratis period – kort krävs men inget
          dras förrän perioden tar slut. Max inlösen stoppar koden automatiskt.
        </p>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Hämtar…</p>
      ) : (
        <div className="space-y-3">
          {rows.map((row, i) => {
            const s = statMap.get(row.code) as any;
            return (
              <div key={i} className="rounded-sm border border-border p-2.5 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={row.code}
                    onChange={(e) => update(i, { code: e.target.value.toUpperCase() })}
                    placeholder="KOD"
                    className="h-9 w-32 rounded-sm border border-border bg-background px-2 text-base sm:text-sm font-mono"
                  />
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={row.percent}
                      onChange={(e) => update(i, { percent: Number(e.target.value) })}
                      className="h-9 w-20 rounded-sm border border-border bg-background px-2 text-base sm:text-sm"
                    />
                    <span className="text-sm text-muted-foreground">%</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      value={row.trialDays ?? 0}
                      onChange={(e) => update(i, { trialDays: Number(e.target.value) || undefined })}
                      className="h-9 w-20 rounded-sm border border-border bg-background px-2 text-base sm:text-sm"
                    />
                    <span className="text-sm text-muted-foreground">provdagar</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      value={row.maxRedemptions ?? 0}
                      onChange={(e) => update(i, { maxRedemptions: Number(e.target.value) || undefined })}
                      className="h-9 w-20 rounded-sm border border-border bg-background px-2 text-base sm:text-sm"
                    />
                    <span className="text-sm text-muted-foreground">max inlösen</span>
                  </div>
                  <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={row.enabled}
                      onChange={(e) => update(i, { enabled: e.target.checked })}
                    />
                    Aktiv
                  </label>
                   <Button
                    type="button"
                     variant="ghost"
                     size="icon"
                    onClick={() => setRows((r) => r.filter((_, idx) => idx !== i))}
                    className="text-muted-foreground hover:text-destructive"
                    aria-label="Ta bort kupong"
                  >
                    <Trash2 className="h-4 w-4" />
                   </Button>
                </div>
                 <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-2">
                   <legend className="mb-1 text-xs font-medium text-muted-foreground">Visas på</legend>
                   {CAMPAIGN_SITES.filter((site) => site.value !== "pizza").map((site) => {
                     const selected = campaignSites(row);
                     const restricted = row.code.trim().toUpperCase() === "SPARA20" && site.value !== "byggliggaren";
                     return (
                       <label key={site.value} className="flex items-center gap-1.5 text-sm text-muted-foreground">
                         <input
                           type="checkbox"
                           checked={selected.includes(site.value)}
                           disabled={restricted}
                           onChange={(e) => update(i, { sites: e.target.checked ? [...selected, site.value] : selected.filter((s) => s !== site.value) })}
                         />
                         {site.label}
                       </label>
                     );
                   })}
                 </fieldset>
                 {row.code.trim().toUpperCase() === "SPARA20" && <p className="text-xs text-muted-foreground">SPARA20 är reserverad för Byggliggaren.</p>}
                <p className="text-xs text-muted-foreground">
                  Inlösta: {row.redeemed ?? 0}
                  {row.maxRedemptions ? ` av ${row.maxRedemptions}` : ""}
                  {s ? ` · Visad ${s.shown} ggr · Klick ${s.cta} ggr` : ""}
                </p>
              </div>
            );
          })}

          <div className="flex flex-wrap gap-2 pt-1">
             <Button
              type="button"
               variant="outline"
               onClick={() => setRows((r) => [...r, { code: "", percent: 20, enabled: true, sites: ["byggliggaren"] }])}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-sm border border-border text-sm"
            >
              <Plus className="h-3.5 w-3.5" /> Ny kupong
             </Button>
             <Button
              type="button"
              onClick={onSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-sm bg-primary text-primary-foreground text-sm font-medium disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Spara
             </Button>
          </div>
        </div>
      )}
    </div>
  );
}
