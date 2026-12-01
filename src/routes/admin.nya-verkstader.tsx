import { createFileRoute } from "@tanstack/react-router";
import { DismissLeadButton } from "@/components/admin/DismissLeadButton";
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Copy, Loader2, Mail, MapPin, Phone, RefreshCw } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { syncWorkshopsNow } from "@/lib/scb-workshops.functions";
import { orgNrLabel, mailHtml, mailtoHref, niceCase, SCB_STATUSES, SCB_STATUS_LABELS, type ScbStatus } from "@/lib/scb-restaurants";
import { sortNewestWorkshops, WORKSHOP_NEWEST_LIMIT, WORKSHOP_SNI_CODES, workshopWelcomeEmail, type WorkshopSni } from "@/lib/scb-workshops";

export const Route = createFileRoute("/admin/nya-verkstader")({
  head: () => ({ meta: [{ title: "Nya verkstäder (SCB) – Admin" }, { name: "robots", content: "noindex" }] }),
  component: WorkshopsPage,
});

type Row = {
  cfar_nr: number; pe_org_nr: string | null; name: string | null; company_name: string | null; sni: string | null;
  street: string | null; city: string | null; phone: string | null; email: string | null; email_blocked: boolean; phone_blocked: boolean;
  start_date: string | null; status: string; contacted_at: string | null; invite_token: string; invite_opened_at: string | null; registered_at: string | null;
};
const d = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", dateStyle: "short" });

function WorkshopsPage() {
  const sync = useServerFn(syncWorkshopsNow);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [running, setRunning] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await (supabase as any).from("scb_workshops").select("*").is("dismissed_at", null).order("start_date", { ascending: false, nullsFirst: false }).limit(500);
    if (error) return toast.error(error.message);
    setRows(sortNewestWorkshops(data ?? []));
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function runSync() {
    setRunning(true);
    try {
      const r = await sync();
      toast.success(`${r.saved} nyaste verkstäder hämtade (${r.added} nya) av ${r.scanned} aktiva i SCB.`);
      await load();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Hämtningen misslyckades"); }
    finally { setRunning(false); }
  }

  async function update(r: Row, patch: Partial<Row>) {
    const { error } = await (supabase as any).from("scb_workshops").update(patch).eq("cfar_nr", r.cfar_nr);
    if (error) return toast.error(error.message);
    setRows((prev) => prev?.map((x) => (x.cfar_nr === r.cfar_nr ? { ...x, ...patch } : x)) ?? null);
  }

  async function copyMail(r: Row) {
    const m = workshopWelcomeEmail(r);
    try {
      await navigator.clipboard.write([new ClipboardItem({
        "text/plain": new Blob([m.body], { type: "text/plain" }),
        "text/html": new Blob([mailHtml(m.body)], { type: "text/html" }),
      })]);
    } catch { await navigator.clipboard.writeText(m.body); }
    toast.success(`Mejlet är kopierat. Ämne: ${m.subject}`);
  }

  function markMailed(r: Row) {
    if (r.status === "ny") void update(r, { status: "kontaktad", contacted_at: new Date().toISOString() });
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Nya verkstäder (SCB)</CardTitle>
          <CardDescription>
            De {WORKSHOP_NEWEST_LIMIT} senast startade bilverkstäderna, plåt-/lackverkstäderna, däckverkstäderna och rekondfirmorna i SCB:s företagsregister. Ställen med reklamspärr tas inte med. Mejlet går till Byggliggaren med en personlig, förifylld startlänk.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={runSync} disabled={running}>
            {running ? <Loader2 className="animate-spin" /> : <RefreshCw />} Hämta {WORKSHOP_NEWEST_LIMIT} nyaste nu
          </Button>
          {running && <p className="mt-2 text-xs text-muted-foreground">Det tar ungefär en minut eftersom SCB begränsar antalet anrop.</p>}
        </CardContent>
      </Card>

      {!rows ? <p className="text-sm text-muted-foreground">Laddar…</p> : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Inga verkstäder hämtade ännu. Klicka på knappen ovan.</p>
      ) : (
        <div className="space-y-2">
          {rows.map((r) => {
            const m = workshopWelcomeEmail(r);
            const email = r.email_blocked ? null : r.email;
            return (
              <Card key={r.cfar_nr}>
                <CardContent className="p-4 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{niceCase(r.name || r.company_name)}</span>
                    <Badge variant="secondary">{WORKSHOP_SNI_CODES[r.sni as WorkshopSni] ?? r.sni}</Badge>
                    {r.start_date && <span className="text-xs text-muted-foreground">Startade {d.format(new Date(r.start_date))}</span>}
                    {r.invite_opened_at && !r.registered_at && <Badge variant="outline">Öppnade länken</Badge>}
                    {r.registered_at && <Badge>Registrerad</Badge>}
                  </div>
                  <div className="text-sm text-muted-foreground space-y-0.5">
                    {r.company_name && r.company_name !== r.name && <div>{niceCase(r.company_name)} · {orgNrLabel(r.pe_org_nr)}</div>}
                    <div className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{[niceCase(r.street), niceCase(r.city)].filter(Boolean).join(", ") || "Adress saknas"}</div>
                    {r.phone && !r.phone_blocked && <a className="flex items-center gap-1 underline" href={`tel:${r.phone}`}><Phone className="h-3.5 w-3.5" />{r.phone}</a>}
                    <div className="flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{email ?? (r.email_blocked ? "E-postspärr" : "E-post saknas i SCB")}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button asChild size="sm" onClick={() => markMailed(r)}>
                      <a href={mailtoHref(email, m)}><Mail /> Öppna mejl</a>
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => { void copyMail(r); markMailed(r); }}><Copy /> Kopiera mejl</Button>
                    <select
                      className="h-8 rounded-md border border-input bg-background px-2 text-sm"
                      value={r.status}
                      onChange={(e) => void update(r, { status: e.target.value as ScbStatus })}
                      aria-label="Status"
                    >
                      {SCB_STATUSES.map((s) => <option key={s} value={s}>{SCB_STATUS_LABELS[s]}</option>)}
                    </select>
                    <DismissLeadButton source="verkstad" id={r.cfar_nr} name={niceCase(r.name || r.company_name) || "Verkstaden"} onChange={() => void load()} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
