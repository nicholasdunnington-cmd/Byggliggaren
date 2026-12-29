import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState, useTransition } from "react";
import {
  adminListEmailTemplates,
  adminRenderEmailTemplate,
} from "@/lib/email-templates.functions";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ADMIN_SITES, type AdminSite } from "@/lib/admin-nav";
import { MAIL_GROUPS, mailCatalogFor, outreachPreview, type MailEntry } from "@/lib/email-catalog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Eye, AlertCircle } from "lucide-react";

export const Route = createFileRoute("/admin/email-templates")({
  head: () => ({
    meta: [{ title: "Mailmallar – Superadmin" }, { name: "robots", content: "noindex" }],
  }),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData({
      queryKey: ["admin", "email-templates"],
      queryFn: () => adminListEmailTemplates(),
    });
  },
  errorComponent: EmailTemplatesError as never,
  notFoundComponent: EmailTemplatesNotFound,
  component: EmailTemplatesPage,
});

type Site = AdminSite | "alla";
type Shown = { title: string; site: string; subject: string; html?: string; text?: string };
const SITE_LABEL = Object.fromEntries(ADMIN_SITES.map((s) => [s.id, s.label])) as Record<AdminSite, string>;
const SENDER: Record<AdminSite, string> = { byggliggaren: "Byggliggaren", restaurangboken: "Restaurangboken", entreprenadkoll: "Entreprenadkoll" };

function EmailTemplatesPage() {
  const { data: listData } = useSuspenseQuery({
    queryKey: ["admin", "email-templates"],
    queryFn: () => adminListEmailTemplates(),
  });
  const renderTemplate = useServerFn(adminRenderEmailTemplate);
  const [site, setSite] = useState<Site>("alla");
  const [shown, setShown] = useState<Shown | null>(null);
  const [isPending, startTransition] = useTransition();
  const templates = new Map(listData.templates.map((t) => [t.name, t]));

  function subjectOf(entry: MailEntry, forSite: AdminSite): string {
    if (entry.preview.kind === "template") return templates.get(entry.preview.name)?.subject ?? "";
    if (entry.preview.kind === "auth") return listData.authSubjects[forSite]?.[entry.preview.type] ?? "";
    return outreachPreview(entry.preview).subject;
  }
  function senderOf(entry: MailEntry, forSite: AdminSite): string {
    if (entry.preview.kind === "outreach") return `Thomas – ${SENDER[forSite]}`;
    const from = entry.preview.kind === "template" ? templates.get(entry.preview.name)?.from : null;
    return forSite === "byggliggaren" && from ? from.replace(/\s*<.*$/, "") : SENDER[forSite];
  }
  function openPreview(entry: MailEntry, forSite: AdminSite) {
    const base = { title: entry.label, site: SITE_LABEL[forSite], subject: subjectOf(entry, forSite) };
    if (entry.preview.kind === "outreach") { setShown({ ...base, text: outreachPreview(entry.preview).body }); return; }
    const preview = entry.preview;
    setShown(base);
    startTransition(async () => {
      try {
        const res = await renderTemplate({ data: { kind: preview.kind, name: preview.kind === "auth" ? preview.type : preview.name, site: forSite } });
        setShown({ ...base, html: res.html });
      } catch {
        setShown({ ...base, text: "Förhandsgranskningen kunde inte visas. Försök igen." });
      }
    });
  }

  const entries = mailCatalogFor(site);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Mailmallar</h1>
        <p className="text-sm text-muted-foreground">Alla mejl som går ut från de tre sajterna, när de skickas och hur de ser ut. {entries.length} mejl visas.</p>
      </div>
      <div role="group" aria-label="Sajt" className="flex flex-wrap gap-1.5">
        {[{ id: "alla" as const, label: "Alla" }, ...ADMIN_SITES].map((s) => (
          <Button key={s.id} size="sm" variant={site === s.id ? "default" : "outline"} aria-pressed={site === s.id} onClick={() => setSite(s.id)}>{s.label}</Button>
        ))}
      </div>

      {MAIL_GROUPS.map((group) => {
        const rows = entries.filter((m) => m.group === group.id);
        if (rows.length === 0) return null;
        return (
          <section key={group.id} aria-labelledby={`mail-${group.id}`} className="space-y-2">
            <div>
              <h2 id={`mail-${group.id}`} className="text-lg font-semibold">{group.title} <span className="text-sm font-normal text-muted-foreground">({rows.length})</span></h2>
              <p className="text-sm text-muted-foreground">{group.intro}</p>
            </div>
            <ul className="divide-y divide-border rounded-md border border-border bg-card">
              {rows.map((entry) => {
                const sites = site === "alla" ? entry.sites : entry.sites.filter((s) => s === site);
                const first = sites[0] ?? "byggliggaren";
                return (
                  <li key={entry.id} className="grid gap-2 p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                    <div className="min-w-0">
                      <p className="font-medium">{entry.label}</p>
                      <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">När:</span> {entry.when}</p>
                      <p className="break-words text-xs text-muted-foreground">Ämne: ”{subjectOf(entry, first)}” · Avsändare: {senderOf(entry, first)}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {sites.map((s) => (
                        <Button key={s} variant="outline" size="sm" disabled={isPending} onClick={() => openPreview(entry, s)} aria-label={`Förhandsgranska ${entry.label} för ${SITE_LABEL[s]}`}>
                          <Eye className="h-4 w-4" />
                          {sites.length > 1 ? SITE_LABEL[s] : "Förhandsgranska"}
                        </Button>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <Dialog open={!!shown} onOpenChange={(open) => { if (!open) setShown(null); }}>
        <DialogContent className="flex max-h-[90dvh] max-w-2xl flex-col gap-3 p-4">
          <DialogHeader>
            <DialogTitle>{shown?.title} · {shown?.site}</DialogTitle>
            <DialogDescription className="break-words">Ämne: {shown?.subject}</DialogDescription>
          </DialogHeader>
          {shown?.html ? (
            <iframe title="Förhandsgranskning av mejlet" sandbox="" srcDoc={shown.html} className="h-[65dvh] w-full rounded-md border border-border bg-white" />
          ) : shown?.text ? (
            <div className="overflow-y-auto whitespace-pre-wrap break-words rounded-md border border-border bg-card p-3 text-sm">{shown.text}</div>
          ) : (
            <div className="space-y-3 p-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-32 w-full" />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EmailTemplatesError({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-destructive">
        <AlertCircle className="h-5 w-5" />
        <h1 className="text-lg font-semibold">Kunde inte ladda mailmallar</h1>
      </div>
      <p className="text-muted-foreground">{error.message}</p>
      <div className="flex gap-2">
        <Button onClick={() => { router.invalidate(); reset(); }}>Försök igen</Button>
        <Button variant="outline" asChild>
          <Link to="/admin">Tillbaka</Link>
        </Button>
      </div>
    </div>
  );
}

function EmailTemplatesNotFound() {
  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold">Sidan hittades inte</h1>
      <p className="text-muted-foreground">Mailmall-vyn finns inte på den här adressen.</p>
      <Button asChild>
        <Link to="/admin">Till admin</Link>
      </Button>
    </div>
  );
}
