import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { adminListCoupons, adminSaveCoupons } from "@/lib/coupons.functions";
import { toast } from "sonner";
import { Loader2, Plus, Trash2 } from "lucide-react";

type Row = { code: string; percent: number; enabled: boolean };

export function CouponSettings() {
  const list = useServerFn(adminListCoupons);
  const save = useServerFn(adminSaveCoupons);
  const { data, isLoading } = useQuery({ queryKey: ["admin", "coupons"], queryFn: () => list({}) });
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

  return (
    <div className="border border-border rounded-md bg-card p-4 space-y-3">
      <div>
        <h2 className="text-sm font-semibold">Kuponger</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Rabatt i procent på bruttopriset (moms justeras automatiskt). Gäller endast första månaden – därefter ordinarie pris.
        </p>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Hämtar…</p>
      ) : (
        <div className="space-y-2">
          {rows.map((row, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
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
              <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <input
                  type="checkbox"
                  checked={row.enabled}
                  onChange={(e) => update(i, { enabled: e.target.checked })}
                />
                Aktiv
              </label>
              <button
                type="button"
                onClick={() => setRows((r) => r.filter((_, idx) => idx !== i))}
                className="text-muted-foreground hover:text-destructive"
                aria-label="Ta bort kupong"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => setRows((r) => [...r, { code: "", percent: 20, enabled: true }])}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-sm border border-border text-sm"
            >
              <Plus className="h-3.5 w-3.5" /> Ny kupong
            </button>
            <button
              type="button"
              onClick={onSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-sm bg-primary text-primary-foreground text-sm font-medium disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Spara
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
