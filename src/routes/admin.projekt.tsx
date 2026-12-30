import { CancelReasons } from "@/components/admin/CancelReasons";
import { EkAccountsOverview } from "@/components/admin/EkAccountsOverview";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { SiteFilter, SiteBadge, useAdminSite, matchesSite } from "@/components/admin/SiteFilter";
import { adminListProjects, adminListAllProjects, adminSetProjectActive, adminSetProjectReview, adminSetDocumentsAddon, adminListUsersWithoutProjects, adminDeleteUser, adminListWorkers, adminOverviewStats, adminListInactiveUsers, adminPurgeInactiveUsers } from "@/lib/admin.functions";
import { filterProjectsByStatus, isCountedActiveProject, type ProjectStatusFilter } from "@/lib/admin-review";
import { TERMS_VERSION } from "@/lib/terms";
import { Link } from "@tanstack/react-router";
import { CheckCircle2, AlertCircle, ChevronRight, MapPin, User, ArrowUpDown, ArrowUp, ArrowDown, Trash2, ShieldAlert, Mail, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { sendTransactionalEmail } from "@/lib/email/send";
import { adminRenderEmailTemplate } from "@/lib/email-templates.functions";
import { Fragment, useMemo, useState } from "react";
import { groupSites, sitesLabel } from "@/lib/restaurant-sites";

export const Route = createFileRoute("/admin/projekt")({
  head: () => ({ meta: [
    { title: "Superadmin – projektöversikt | Byggliggaren" },
    { name: "description", content: "Hantera projekt, aktivering och användare i Byggliggarens superadmin." },
    { property: "og:title", content: "Superadmin – projektöversikt | Byggliggaren" },
    { property: "og:description", content: "Hantera projekt, aktivering och användare i Byggliggarens superadmin." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AdminProjects,
});

const CANCEL_REASON_LABELS: Record<string, string> = {
  project_completed: "Projektet färdigställt",
  not_needed: "Behöver inte just nu",
  service_issues: "Problem med tjänsten",
  too_expensive: "För dyrt",
  missing_feature: "Saknar viktig funktion",
  switched_provider: "Bytt leverantör",
  other: "Annan orsak",
};

function cancelReasonLabel(r?: string | null) {
  if (!r) return "Ingen orsak angiven";
  return CANCEL_REASON_LABELS[r] ?? r;
}

function fmtDate(s: string | null) {
  if (!s) return "–";
  return new Date(s).toLocaleDateString("sv-SE");
}

function fmtRelative(s: string | null) {
  if (!s) return "Aldrig";
  const diff = Date.now() - new Date(s).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "nyss";
  if (min < 60) return `${min} min sedan`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} tim sedan`;
  const d = Math.floor(h / 24);
  return `${d} d sedan`;
}

/**
 * Cancellation cell for the admin project lists. Shows the schedule state
 * (scheduled to end at period end vs already ended vs running), the customer's
 * recorded reason + date, and whether the customer cancelled "i förtid"
 * (before the project's planned end_date).
 *
 * The reason is shown whenever it exists and the cancellation has not been
 * reversed by a reactivation — i.e. when the project is inactive OR a
 * cancellation is still scheduled. This means the reason remains visible after
 * Stripe deletes the subscription (which resets cancel_at_period_end to false).
 */
function CancelCell(p: {
  active?: boolean;
  cancel_at_period_end?: boolean | null;
  current_period_end?: string | null;
  cancel_reason?: string | null;
  cancel_reason_note?: string | null;
  cancel_reason_at?: string | null;
  end_date?: string | null;
}) {
  const scheduled = !!p.cancel_at_period_end;
  const showCancel = !!p.cancel_reason && (!p.active || scheduled);
  const early =
    !!p.cancel_reason_at &&
    !!p.end_date &&
    new Date(p.cancel_reason_at).getTime() < new Date(p.end_date).getTime();
  const earlyUnknown = showCancel && !p.end_date;

  return (
    <div className="space-y-0.5 max-w-[230px]">
      <div className={scheduled ? "text-destructive font-medium" : "text-muted-foreground"}>
        {scheduled ? (
          <span className="inline-flex items-center gap-1">
            <AlertCircle className="h-3 w-3" />
            Sägs upp{p.current_period_end ? ` t.o.m. ${fmtDate(p.current_period_end)}` : ""}
          </span>
        ) : !p.active ? (
          showCancel ? "Avslutat av kund" : "Inaktiv"
        ) : (
          "Nej"
        )}
      </div>

      {showCancel && (
        <div className="text-muted-foreground font-normal whitespace-normal">
          <span className="font-medium text-foreground">{cancelReasonLabel(p.cancel_reason)}</span>
          {p.cancel_reason_at ? ` · ${fmtDate(p.cancel_reason_at)}` : ""}
          {p.cancel_reason_note ? ` – "${p.cancel_reason_note}"` : ""}
        </div>
      )}

      {showCancel && (
        <div className={early ? "text-destructive font-medium" : "text-muted-foreground"}>
          I förtid: {early ? "Ja" : earlyUnknown ? "–" : "Nej"}
        </div>
      )}
    </div>
  );
}

function IntegrationCell(p: { fortnox_connected?: boolean; bokio_connected?: boolean }) {
  const integrations = [p.fortnox_connected ? "Fortnox" : null, p.bokio_connected ? "Bokio" : null].filter(Boolean);
  return integrations.length ? (
    <span className="font-medium text-foreground">{integrations.join(" + ")}</span>
  ) : (
    <span className="text-muted-foreground">Ingen</span>
  );
}

type Project = {
  id: string;
  name: string;
  address: string;
  owner_id: string | null;
  active: boolean;
  is_review?: boolean | null;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  stripe_subscription_id: string | null;
  stripe_customer_id?: string | null;
  cancel_at_period_end?: boolean | null;
  current_period_end?: string | null;
  cancel_reason?: string | null;
  cancel_reason_note?: string | null;
  cancel_reason_at?: string | null;
  terms_version?: string | null;
  terms_accepted_at?: string | null;
  owner: { email: string | null; full_name: string | null } | null;

  login_total: number;
  login_unique_users: number;
  login_last_ts: string | null;
  login_avg_per_user: number;
  fortnox_connected?: boolean;
  bokio_connected?: boolean;
  parent_project_id?: string | null;
  /** Restaurangboken: extra verksamhetsställen i samma abonnemang. */
  sites?: Project[];
};

type SortKey = "name" | "logins" | "users" | "avg" | "last";
type SortDir = "asc" | "desc";

function AdminProjects() {
  const fn = useServerFn(adminListProjects);
  const setActiveFn = useServerFn(adminSetProjectActive);
  const qc = useQueryClient();
  const listUsersFn = useServerFn(adminListUsersWithoutProjects);
  const { data: orphanUsers } = useQuery({ queryKey: ["admin", "users-no-project"], queryFn: () => listUsersFn() });
  const statsFn = useServerFn(adminOverviewStats);
  const { data: stats } = useQuery({ queryKey: ["admin", "overview-stats"], queryFn: () => statsFn() });

  const [site, setSite] = useAdminSite();
  const { data: rawProjects, isLoading } = useQuery({ queryKey: ["admin", "projects"], queryFn: () => fn() });
  const data = useMemo(
    () => rawProjects?.filter((p) => matchesSite(site, (p as { site_brand?: string }).site_brand)),
    [rawProjects, site],
  );

  const mutation = useMutation({
    mutationFn: (vars: { projectId: string; active: boolean; freeMonth?: boolean; freeWeek?: boolean }) =>
      setActiveFn({ data: vars }),
    onSuccess: (_d, vars) => {
      toast.success(vars.active ? "Projekt aktiverat" : "Projekt inaktiverat");
      qc.invalidateQueries({ queryKey: ["admin", "projects"] });
      qc.invalidateQueries({ queryKey: ["admin", "all-projects"] });
      qc.invalidateQueries({ queryKey: ["admin", "overview-stats"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Ett abonnemang = en rad; extra verksamhetsställen visas under huvudverksamheten.
  const grouped = groupSites((data ?? []) as Project[]).reduce<Record<string, Project[]>>((acc, p) => {
    const key = p.owner_id ?? "__none__";
    if (!acc[key]) acc[key] = [];
    acc[key].push(p as Project);
    return acc;
  }, {});

  const ownerKeys = Object.keys(grouped).sort((a, b) => {
    const aActive = grouped[a].filter((p) => p.active).length;
    const bActive = grouped[b].filter((p) => p.active).length;
    if (aActive !== bActive) return bActive - aActive;
    if (grouped[a].length !== grouped[b].length) return grouped[b].length - grouped[a].length;
    return (grouped[a][0].owner?.email ?? "").toLowerCase().localeCompare((grouped[b][0].owner?.email ?? "").toLowerCase());
  });

  if (site === "entreprenadkoll") return <div className="space-y-5">
    <SiteFilter value={site} onChange={setSite} />
    <EkAccountsOverview />
  </div>;

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold">Översikt</h1>
          <SiteFilter value={site} onChange={setSite} />
        </div>
        <p className="text-sm text-muted-foreground mt-1">Nyckeltal och registrerade användare. Klicka på en användare för detaljer.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Registrerade användare" value={stats?.registeredUsers ?? "–"} />
        <Stat label="Aktiva projekt" value={stats?.activeProjects ?? "–"} />
        <Stat label="Användare med aktivt projekt" value={stats?.usersWithActiveProjects ?? "–"} />
        <Stat label="Inloggningar idag" value={stats?.loginsToday ?? "–"} />
        <Stat label="Arbetare inloggade (30 dagar)" value={stats?.workersLastMonth ?? "–"} />
        <Stat label="Arbetarinloggningar/dag (snitt 7 dgr)" value={stats?.workerLoginsPerDay ?? "–"} />
      </div>

      <AllProjectsSection />


      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">Registrerade användare med projekt</h2>
          <span className="text-xs text-muted-foreground">{ownerKeys.length} st · proj. / aktiva</span>
        </div>

        {isLoading ? (
          <p className="p-6 text-sm text-muted-foreground border border-border rounded-md bg-card">Laddar…</p>
        ) : !data || data.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground border border-border rounded-md bg-card">Inga projekt än.</p>
        ) : (
          ownerKeys.map((key) => {
            const projects = grouped[key];
            const owner = projects[0].owner;
            return (
              <UserGroup
                key={key}
                owner={owner}
                projects={projects}
                mutation={mutation}
              />
            );
          })
        )}
      </div>

      <OrphanUsersSection users={orphanUsers ?? []} />
      <InactiveUsersSection />
      <WorkersSection />
      <CancelReasons />
    </div>
  );
}

type AllProject = {
  id: string;
  name: string;
  address: string | null;
  city?: string | null;
  industry?: string | null;
  owner_id: string | null;
  active: boolean;
  is_review?: boolean | null;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  stripe_subscription_id: string | null;
  cancel_at_period_end?: boolean | null;
  current_period_end?: string | null;
  cancel_reason?: string | null;
  cancel_reason_note?: string | null;
  cancel_reason_at?: string | null;
  owner: { email: string | null; full_name: string | null; is_review?: boolean } | null;
  documents_addon_active?: boolean | null;
  documents_addon_status?: string | null;
  fortnox_connected?: boolean;
  bokio_connected?: boolean;
  parent_project_id?: string | null;
  sites?: AllProject[];
};

/** Visar ett abonnemangs verksamhetsställen som en liten utfällbar etikett. */
function SitesToggle({ count, open, onToggle }: { count: number; open: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className="ml-1 inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-border px-2 py-0.5 text-[10px] font-medium text-muted-foreground hover:bg-surface"
    >
      <ChevronRight className={`h-3 w-3 transition-transform ${open ? "rotate-90" : ""}`} />
      {sitesLabel(count)}
    </button>
  );
}

function SitesList({ sites }: { sites: { id: string; name: string; address: string | null; city?: string | null; active: boolean }[] }) {
  return (
    <ul className="space-y-1">
      {sites.map((s) => (
        <li key={s.id} className="flex flex-wrap items-center gap-x-2 text-xs">
          <MapPin className="h-3 w-3 text-muted-foreground" />
          <Link to="/projects/$id" params={{ id: s.id }} className="font-medium text-primary hover:underline">{s.name}</Link>
          <span className="text-muted-foreground">{[s.address, s.city].filter(Boolean).join(", ") || "–"}</span>
          <span className={s.active ? "text-success" : "text-muted-foreground"}>{s.active ? "Aktiv" : "Inaktiv"}</span>
        </li>
      ))}
    </ul>
  );
}

function AllProjectsSection() {
  const listAllFn = useServerFn(adminListAllProjects);
  const setActiveFn = useServerFn(adminSetProjectActive);
  const setReviewFn = useServerFn(adminSetProjectReview);
  const setDocsFn = useServerFn(adminSetDocumentsAddon);
  const qc = useQueryClient();
  const [filter, setFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProjectStatusFilter>("all");

  const [site] = useAdminSite();
  const { data: rawAll, isLoading } = useQuery({ queryKey: ["admin", "all-projects"], queryFn: () => listAllFn() });
  const data = useMemo(
    () => rawAll?.filter((p) => matchesSite(site, (p as { site_brand?: string }).site_brand)),
    [rawAll, site],
  );

  const mutation = useMutation({
    mutationFn: (vars: { projectId: string; active: boolean; freeMonths?: number; freeWeek?: boolean }) => setActiveFn({ data: vars }),
    onSuccess: (_d, vars) => {
      toast.success(vars.active ? "Projekt aktiverat utan betalning" : "Projekt inaktiverat");
      qc.invalidateQueries({ queryKey: ["admin", "all-projects"] });
      qc.invalidateQueries({ queryKey: ["admin", "projects"] });
      qc.invalidateQueries({ queryKey: ["admin", "overview-stats"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const docsMutation = useMutation({
    mutationFn: (vars: { projectId: string; active: boolean; oneMonth?: boolean }) => setDocsFn({ data: vars }),
    onSuccess: (_d, vars) => {
      toast.success(vars.active ? "Dokumenttillägg aktiverat" : "Dokumenttillägg avaktiverat");
      qc.invalidateQueries({ queryKey: ["admin", "all-projects"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const reviewMutation = useMutation({
    mutationFn: (vars: { projectId: string; isReview: boolean }) => setReviewFn({ data: vars }),
    onSuccess: (_d, vars) => {
      toast.success(vars.isReview ? "Markerat som reviewprojekt" : "Avmarkerat som reviewprojekt");
      qc.invalidateQueries({ queryKey: ["admin", "all-projects"] });
      qc.invalidateQueries({ queryKey: ["admin", "projects"] });
      qc.invalidateQueries({ queryKey: ["admin", "overview-stats"] });
      qc.invalidateQueries({ queryKey: ["admin", "analytics"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Ett abonnemang = en rad; sökningen träffar även namn och adress på extra verksamhetsställen.
  const groups = useMemo(() => groupSites((data ?? []) as AllProject[]), [data]);
  const [openSites, setOpenSites] = useState<Set<string>>(() => new Set());
  const toggleSites = (id: string) =>
    setOpenSites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const rows = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return filterProjectsByStatus(
      groups.map((p) => ({ ...p, owner_is_review: Boolean(p.owner?.is_review) })),
      statusFilter,
    )
      .filter((p) =>
        !q
          ? true
          : [p, ...p.sites].some((x) =>
              [x.name, x.address, x.city, p.owner?.email, p.owner?.full_name]
                .filter(Boolean)
                .some((v) => String(v).toLowerCase().includes(q)),
            ),
      );
  }, [groups, filter, statusFilter]);

  const activeCount = groups.filter((p) =>
    isCountedActiveProject({ active: p.active, is_review: p.is_review, owner_is_review: p.owner?.is_review }),
  ).length;

  function activate(p: AllProject, months: number) {
    const label = months === 0 ? "tillsvidare (utan betalning)" : `${months} mån utan betalning`;
    if (confirm(`Aktivera ${p.name} – ${label}?`)) {
      mutation.mutate({ projectId: p.id, active: true, freeMonths: months });
    }
  }

  return (
    <div className="border border-border rounded-md bg-card overflow-hidden">
      <div className="px-4 py-3 border-b border-border space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">
            Alla projekt{" "}
            <span className="text-sm font-normal text-muted-foreground">
              ({groups.length} st · {activeCount} aktiva)
            </span>
          </h2>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={statusFilter === "active"}
                onChange={(e) => setStatusFilter(e.target.checked ? "active" : "all")}
              />
              Visa enbart aktiva projekt
            </label>
            <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={statusFilter === "inactive"}
                onChange={(e) => setStatusFilter(e.target.checked ? "inactive" : "all")}
              />
              Visa bara inaktiva
            </label>
          </div>
        </div>
        <Input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Sök projekt, ort eller e-post…"
          className="h-9 text-sm"
        />
      </div>
      {isLoading ? (
        <p className="p-4 text-sm text-muted-foreground">Laddar…</p>
      ) : rows.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">Inga projekt matchar.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[980px]">
            <thead className="bg-surface text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="text-left px-4 py-2">Projekt</th>
                <th className="text-left px-3 py-2">Ägare</th>
                <th className="text-left px-3 py-2 whitespace-nowrap">Skapat</th>
                <th className="text-left px-3 py-2 whitespace-nowrap">Startdatum</th>
                <th className="text-left px-3 py-2">Status</th>
                <th className="text-left px-3 py-2">Integrationer</th>
                <th className="text-left px-3 py-2 whitespace-nowrap">Avbrutit / anledning</th>

                <th className="text-left px-3 py-2 whitespace-nowrap">Nästa betalning</th>
                <th className="text-left px-3 py-2 whitespace-nowrap">Slutdatum</th>
                <th className="text-right px-4 py-2">Åtgärder</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((p) => {
                const busy = mutation.isPending && mutation.variables?.projectId === p.id;
                const reviewBusy = reviewMutation.isPending && reviewMutation.variables?.projectId === p.id;
                const isReview = Boolean(p.is_review);
                const extra = p.sites;
                const sitesOpen = openSites.has(p.id);
                return (
                  <Fragment key={p.id}>
                  <tr>
                    <td className="px-4 py-2">
                      <Link to="/projects/$id" params={{ id: p.id }} className="font-medium text-primary hover:underline">
                        {p.name}
                      </Link>{" "}
                      <SiteBadge value={(p as { site_brand?: string }).site_brand} />
                      {isReview && (
                        <span className="ml-1 inline-flex items-center rounded-full border border-border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                          Review
                        </span>
                      )}
                      {extra.length > 0 && <SitesToggle count={extra.length + 1} open={sitesOpen} onToggle={() => toggleSites(p.id)} />}
                      <div className="text-xs text-muted-foreground">
                        {[p.address, p.city].filter(Boolean).join(", ") || "–"}
                      </div>
                      <label className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isReview}
                          disabled={reviewBusy}
                          onChange={(e) => reviewMutation.mutate({ projectId: p.id, isReview: e.target.checked })}
                        />
                        Reviewprojekt
                      </label>
                    </td>
                    <td className="px-3 py-2 text-xs break-all">{p.owner?.email ?? "–"}</td>
                    <td className="px-3 py-2 text-xs text-muted-foreground whitespace-nowrap">{fmtDate(p.created_at)}</td>
                    <td className="px-3 py-2 text-xs whitespace-nowrap">{fmtDate(p.start_date)}</td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {p.active ? (
                        <span className="inline-flex items-center gap-1 text-success text-xs font-medium">
                          <CheckCircle2 className="h-3 w-3" />Aktiv
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-muted-foreground text-xs">
                          <AlertCircle className="h-3 w-3" />Inaktiv
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-xs whitespace-nowrap"><IntegrationCell {...p} /></td>
                    <td className="px-3 py-2 text-xs align-top">
                      <CancelCell {...p} />
                    </td>
                    <td className="px-3 py-2 text-xs whitespace-nowrap">
                      {!p.active ? (
                        <span className="text-muted-foreground">–</span>
                      ) : p.cancel_at_period_end ? (
                        <span className="text-destructive">
                          Ingen{p.current_period_end ? ` – t.o.m. ${fmtDate(p.current_period_end)}` : ""}
                        </span>
                      ) : p.current_period_end ? (
                        <span className="text-success">{fmtDate(p.current_period_end)}</span>
                      ) : p.stripe_subscription_id ? (
                        <span className="text-muted-foreground">Löpande</span>
                      ) : (
                        <span className="text-muted-foreground">Kostnadsfritt</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-xs whitespace-nowrap">
                      {p.end_date ? (
                        <span className={new Date(p.end_date) < new Date() ? "text-destructive font-medium" : ""}>
                          {fmtDate(p.end_date)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Tillsvidare</span>
                      )}
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {p.active ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => {
                              if (confirm(`Inaktivera ${p.name}?`)) mutation.mutate({ projectId: p.id, active: false });
                            }}
                          >
                            Inaktivera
                          </Button>
                        ) : (
                          <>
                            <Button size="sm" disabled={busy} onClick={() => activate(p, 1)}>
                              Aktivera 1 mån
                            </Button>
                            {(p as { site_brand?: string }).site_brand === "byggliggaren" && (
                              <Button size="sm" variant="outline" disabled={busy} onClick={() => {
                                if (confirm(`Aktivera ${p.name} kostnadsfritt i 7 dagar från nu?`)) {
                                  mutation.mutate({ projectId: p.id, active: true, freeWeek: true });
                                }
                              }}>
                                Aktivera 1 vecka
                              </Button>
                            )}
                            <Button size="sm" variant="outline" disabled={busy} onClick={() => activate(p, 3)}>
                              3 mån
                            </Button>
                            <Button size="sm" variant="outline" disabled={busy} onClick={() => activate(p, 0)}>
                              Tillsvidare
                            </Button>
                          </>
                        )}
                        <Button
                          size="sm"
                          variant={p.documents_addon_active ? "outline" : "secondary"}
                          disabled={docsMutation.isPending && docsMutation.variables?.projectId === p.id}
                          onClick={() => {
                            const turningOn = !p.documents_addon_active;
                            if (confirm(turningOn ? `Aktivera dokumenttillägget för ${p.name} (utan betalning)?` : `Avaktivera dokumenttillägget för ${p.name}?`)) {
                              docsMutation.mutate({ projectId: p.id, active: turningOn });
                            }
                          }}
                        >
                          {p.documents_addon_active ? (p.documents_addon_status === "admin_month" ? "Tillägg aktivt (1 mån)" : "Tillägg aktivt") : "Aktivera tillägg"}
                        </Button>
                        {!p.documents_addon_active && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={docsMutation.isPending && docsMutation.variables?.projectId === p.id}
                            onClick={() => {
                              if (confirm(`Aktivera dokumenttillägget för ${p.name} kostnadsfritt i 1 månad?`)) {
                                docsMutation.mutate({ projectId: p.id, active: true, oneMonth: true });
                              }
                            }}
                          >
                            Tillägg 1 mån
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                  {sitesOpen && extra.length > 0 && (
                    <tr className="bg-surface/50">
                      <td colSpan={10} className="px-4 py-2 pl-8">
                        <p className="mb-1 text-[11px] text-muted-foreground">Samma abonnemang – följer huvudverksamhetens aktivering:</p>
                        <SitesList sites={[p, ...extra]} />
                      </td>
                    </tr>
                  )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="px-4 py-2 border-t border-border text-[11px] text-muted-foreground">
        Aktivering här sker utan betalning i Stripe. "Tillsvidare" ger fri åtkomst utan slutdatum. "Aktivera tillägg" slår på/av dokumenttillägget (Arbetsmiljö & Dokument) utan Stripe.
      </p>
    </div>
  );
}

function WorkersSection() {

  const listWorkersFn = useServerFn(adminListWorkers);
  const { data, isLoading } = useQuery({ queryKey: ["admin", "workers"], queryFn: () => listWorkersFn() });
  const workers = data ?? [];
  return (
    <div className="border border-border rounded-md bg-card overflow-hidden">
      <div className="px-4 py-3 border-b border-border">
        <h2 className="text-lg font-semibold">Arbetare <span className="text-sm font-normal text-muted-foreground">({workers.length})</span></h2>
        <p className="text-xs text-muted-foreground mt-1">Alla registrerade arbetare och vilket projekt de tillhör.</p>
      </div>
      {isLoading ? (
        <p className="p-4 text-sm text-muted-foreground">Laddar…</p>
      ) : workers.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">Inga arbetare registrerade än.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[720px]">
            <thead className="bg-surface text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="text-left px-4 py-2">Namn</th>
                <th className="text-left px-4 py-2">Roll</th>
                <th className="text-left px-4 py-2">Företag</th>
                <th className="text-left px-4 py-2">Projekt</th>
                <th className="text-left px-4 py-2 whitespace-nowrap">Senaste aktivitet</th>
                <th className="text-left px-4 py-2 whitespace-nowrap">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {workers.map((w) => (
                <tr key={w.id}>
                  <td className="px-4 py-2 font-medium whitespace-nowrap">{w.name}</td>
                  <td className="px-4 py-2 text-muted-foreground whitespace-nowrap">{w.role ?? "–"}</td>
                  <td className="px-4 py-2 text-muted-foreground whitespace-nowrap">{w.company_name ?? "–"}</td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    {w.project_id ? (
                      <Link to="/projects/$id" params={{ id: w.project_id }} className="text-primary hover:underline">
                        {w.project_name}
                      </Link>
                    ) : (
                      <span className="text-muted-foreground">–</span>
                    )}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    {w.last_check_in_ts ? (
                      <div className="flex flex-col">
                        <span className="text-xs">
                          {new Date(w.last_check_in_ts).toLocaleString("sv-SE", { dateStyle: "short", timeStyle: "short" })}
                          {" "}
                          <span className={w.last_check_in_type === "in" ? "text-success" : "text-muted-foreground"}>
                            ({w.last_check_in_type === "in" ? "in" : "ut"})
                          </span>
                        </span>
                        <span className="text-[10px] text-muted-foreground">{fmtRelative(w.last_check_in_ts)}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">Ingen</span>
                    )}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    {w.project_active ? (
                      <span className="inline-flex items-center gap-1 text-success text-xs font-medium"><CheckCircle2 className="h-3 w-3" />Aktiv</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-muted-foreground text-xs"><AlertCircle className="h-3 w-3" />Inaktiv</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const NUDGE_TEMPLATE = "nudge-new-registrant";
const NUDGE_SUBJECT = "Ni registrerade er nyligen – dags att utmana er personalliggare?";

function NudgeButton({ email }: { email: string | null }) {
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const renderTemplate = useServerFn(adminRenderEmailTemplate);
  const { data, isPending } = useQuery({
    queryKey: ["nudge-preview"],
    queryFn: () => renderTemplate({ data: { name: NUDGE_TEMPLATE } }),
    enabled: open,
    staleTime: 5 * 60 * 1000,
  });
  if (!email) return null;
  return (
    <>
      <Button size="sm" variant="outline" disabled={sent} onClick={() => setOpen(true)}>
        <Mail className="h-3.5 w-3.5 mr-1" />
        {sent ? "Skickat" : "Skicka mail"}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Förhandsvisning av mail</DialogTitle>
            <DialogDescription>
              Till: {email} · Från: info@byggliggaren.com
              <br />
              Ämne: {NUDGE_SUBJECT}
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[55vh] overflow-y-auto rounded-md border border-border bg-white">
            {isPending || !data?.html ? (
              <div className="p-6 text-sm text-muted-foreground flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" /> Renderar mailet…
              </div>
            ) : (
              <div dangerouslySetInnerHTML={{ __html: data.html }} />
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Avbryt
            </Button>
            <Button
              disabled={sending}
              onClick={async () => {
                setSending(true);
                try {
                  await sendTransactionalEmail({
                    templateName: NUDGE_TEMPLATE,
                    recipientEmail: email,
                    idempotencyKey: `${NUDGE_TEMPLATE}-${email}-${Date.now()}`,
                  });
                  setSent(true);
                  setOpen(false);
                  toast.success(`Mail skickat till ${email}`);
                } catch {
                  toast.error("Kunde inte skicka mailet");
                } finally {
                  setSending(false);
                }
              }}
            >
              {sending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
              Skicka mail
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}


function InactiveUsersSection() {
  const listFn = useServerFn(adminListInactiveUsers);
  const purgeFn = useServerFn(adminPurgeInactiveUsers);
  const qc = useQueryClient();
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState(false);
  const [phrase, setPhrase] = useState("");

  const { data, isLoading } = useQuery({ queryKey: ["admin", "inactive-users"], queryFn: () => listFn() });
  const users = data ?? [];
  const chosen = users.filter((u) => selected[u.id]).map((u) => u.id);

  const mutation = useMutation({
    mutationFn: (vars: { confirmPhrase: string; userIds?: string[] }) => purgeFn({ data: vars }),
    onSuccess: (res: any) => {
      toast.success(`${res.deleted} konto(n) raderade`);
      setSelected({});
      setPhrase("");
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["admin", "inactive-users"] });
      qc.invalidateQueries({ queryKey: ["admin", "users-no-project"] });
      qc.invalidateQueries({ queryKey: ["admin", "overview-stats"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="border border-border rounded-md bg-card overflow-hidden">
      <div className="px-4 py-3 border-b border-border">
        <h2 className="text-lg font-semibold">
          Inaktiva konton <span className="text-sm font-normal text-muted-foreground">({users.length})</span>
        </h2>
        <p className="text-xs text-muted-foreground mt-1">
          Konton utan inloggning i 3 månader som inte är arbetare på ett projekt, inte har pågående projekt och inte har
          projekt inom arkivtiden på 2 år.
        </p>
      </div>

      {isLoading ? (
        <p className="p-6 text-sm text-muted-foreground">Laddar…</p>
      ) : users.length === 0 ? (
        <p className="p-6 text-sm text-muted-foreground">Inga konton kan raderas just nu.</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[640px]">
              <thead className="bg-surface text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-2 w-8"></th>
                  <th className="text-left px-4 py-2">E-post</th>
                  <th className="text-left px-4 py-2">Namn</th>
                  <th className="text-left px-4 py-2 whitespace-nowrap">Senaste aktivitet</th>
                  <th className="text-left px-4 py-2 whitespace-nowrap">Egna projekt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-2">
                      <input
                        type="checkbox"
                        aria-label={`Välj ${u.email ?? u.id}`}
                        checked={!!selected[u.id]}
                        onChange={(e) => setSelected((s) => ({ ...s, [u.id]: e.target.checked }))}
                      />
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap">{u.email ?? "–"}</td>
                    <td className="px-4 py-2 text-muted-foreground whitespace-nowrap">{u.full_name ?? "–"}</td>
                    <td className="px-4 py-2 text-muted-foreground whitespace-nowrap">
                      {u.last_activity_at ? fmtDate(u.last_activity_at) : "–"}
                    </td>
                    <td className="px-4 py-2 text-muted-foreground whitespace-nowrap">{u.owned_projects}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 border-t border-border flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              className="text-destructive border-destructive/40 hover:bg-destructive/10"
              onClick={() => setOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5 mr-1" />
              {chosen.length > 0 ? `Radera valda (${chosen.length})` : `Radera alla (${users.length})`}
            </Button>
          </div>
        </>
      )}

      <Dialog open={open} onOpenChange={(o) => { if (!o) { setPhrase(""); setOpen(false); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-destructive" /> Radera inaktiva konton
            </DialogTitle>
            <DialogDescription>
              {chosen.length > 0 ? `${chosen.length} valda konton` : `Samtliga ${users.length} konton i listan`} raderas
              permanent tillsammans med eventuella egna projekt vars arkivtid på 2 år har passerat. Åtgärden kan inte ångras.
            </DialogDescription>
          </DialogHeader>
          <div>
            <Label htmlFor="purge-phrase">Skriv "RADERA INAKTIVA"</Label>
            <Input id="purge-phrase" value={phrase} onChange={(e) => setPhrase(e.target.value)} placeholder="RADERA INAKTIVA" autoComplete="off" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setPhrase(""); setOpen(false); }}>Avbryt</Button>
            <Button
              variant="destructive"
              disabled={phrase !== "RADERA INAKTIVA" || mutation.isPending}
              onClick={() => mutation.mutate({ confirmPhrase: phrase, userIds: chosen.length > 0 ? chosen : undefined })}
            >
              {mutation.isPending ? "Raderar…" : "Radera permanent"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function OrphanUsersSection({ users }: { users: Array<{ id: string; email: string | null; full_name: string | null; created_at: string; last_login?: string | null }> }) {
  const [target, setTarget] = useState<{ id: string; email: string } | null>(null);
  if (users.length === 0) {
    return (
      <div className="border border-border rounded-md bg-card p-4">
        <h2 className="text-lg font-semibold">Registrerade utan projekt</h2>
        <p className="text-sm text-muted-foreground mt-1">Inga användare utan projekt just nu.</p>
      </div>
    );
  }
  return (
    <div className="border border-border rounded-md bg-card overflow-hidden">
      <div className="px-4 py-3 border-b border-border">
        <h2 className="text-lg font-semibold">Registrerade utan projekt <span className="text-sm font-normal text-muted-foreground">({users.length})</span></h2>
        <p className="text-xs text-muted-foreground mt-1">Användare som skapat konto men aldrig aktiverat ett projekt.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[640px]">
          <thead className="bg-surface text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="text-left px-4 py-2">E-post</th>
              <th className="text-left px-4 py-2">Namn</th>
              <th className="text-left px-4 py-2 whitespace-nowrap">Registrerad</th>
              <th className="text-left px-4 py-2 whitespace-nowrap">Senast inloggad</th>
              <th className="text-right px-4 py-2">Åtgärd</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-2 whitespace-nowrap">{u.email ?? "–"}</td>
                <td className="px-4 py-2 text-muted-foreground whitespace-nowrap">{u.full_name ?? "–"}</td>
                <td className="px-4 py-2 text-muted-foreground whitespace-nowrap">{fmtDate(u.created_at)}</td>
                <td className="px-4 py-2 text-muted-foreground whitespace-nowrap" title={u.last_login ?? undefined}>
                  {u.last_login ? fmtRelative(u.last_login) : "Aldrig"}
                </td>
                <td className="px-4 py-2 text-right">
                  <div className="inline-flex flex-wrap gap-2 justify-end">
                    <NudgeButton email={u.email} />
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-destructive border-destructive/40 hover:bg-destructive/10"
                      onClick={() => setTarget({ id: u.id, email: u.email ?? "" })}
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1" /> Radera
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <DeleteUserDialog target={target} onClose={() => setTarget(null)} />
    </div>
  );
}

function DeleteUserDialog({ target, onClose }: { target: { id: string; email: string } | null; onClose: () => void }) {
  const deleteFn = useServerFn(adminDeleteUser);
  const qc = useQueryClient();
  const [emailInput, setEmailInput] = useState("");
  const [phraseInput, setPhraseInput] = useState("");
  const mutation = useMutation({
    mutationFn: (vars: { targetUserId: string; confirmEmail: string; confirmPhrase: string }) =>
      deleteFn({ data: vars }),
    onSuccess: () => {
      toast.success("Användaren har raderats");
      qc.invalidateQueries({ queryKey: ["admin", "users-no-project"] });
      qc.invalidateQueries({ queryKey: ["admin", "projects"] });
      setEmailInput("");
      setPhraseInput("");
      onClose();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const open = !!target;
  const canDelete =
    !!target &&
    emailInput.trim().toLowerCase() === target.email.toLowerCase() &&
    phraseInput === "RADERA PERMANENT";

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { setEmailInput(""); setPhraseInput(""); onClose(); } }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><ShieldAlert className="h-5 w-5 text-destructive" /> Radera användare permanent</DialogTitle>
          <DialogDescription>
            Detta raderar kontot <strong>{target?.email}</strong> från autentisering och profilen. Åtgärden kan inte ångras. Användare som äger projekt kan inte raderas (arkivkrav enligt Skatteverket).
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label htmlFor="confirm-email">Steg 1 – Skriv användarens e-post</Label>
            <Input id="confirm-email" value={emailInput} onChange={(e) => setEmailInput(e.target.value)} placeholder={target?.email} autoComplete="off" />
          </div>
          <div>
            <Label htmlFor="confirm-phrase">Steg 2 – Skriv "RADERA PERMANENT"</Label>
            <Input id="confirm-phrase" value={phraseInput} onChange={(e) => setPhraseInput(e.target.value)} placeholder="RADERA PERMANENT" autoComplete="off" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { setEmailInput(""); setPhraseInput(""); onClose(); }}>Avbryt</Button>
          <Button
            variant="destructive"
            disabled={!canDelete || mutation.isPending}
            onClick={() => target && mutation.mutate({ targetUserId: target.id, confirmEmail: emailInput.trim(), confirmPhrase: phraseInput })}
          >
            {mutation.isPending ? "Raderar…" : "Radera permanent"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function UserGroup({
  owner,
  projects,
  mutation,
}: {
  owner: { email: string | null; full_name: string | null } | null;
  projects: Project[];
  mutation: ReturnType<typeof useMutation<any, Error, any>>;
}) {
  const [open, setOpen] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("last");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const activeCount = projects.filter((p) => p.active).length;

  const sorted = useMemo(() => {
    const arr = [...projects];
    arr.sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      switch (sortKey) {
        case "name":
          return a.name.localeCompare(b.name) * dir;
        case "logins":
          return (a.login_total - b.login_total) * dir;
        case "users":
          return (a.login_unique_users - b.login_unique_users) * dir;
        case "avg":
          return (a.login_avg_per_user - b.login_avg_per_user) * dir;
        case "last": {
          const av = a.login_last_ts ? new Date(a.login_last_ts).getTime() : 0;
          const bv = b.login_last_ts ? new Date(b.login_last_ts).getTime() : 0;
          return (av - bv) * dir;
        }
      }
    });
    return arr;
  }, [projects, sortKey, sortDir]);

  function toggleSort(k: SortKey) {
    if (sortKey === k) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(k);
      setSortDir(k === "name" ? "asc" : "desc");
    }
  }

  function SortIcon({ k }: { k: SortKey }) {
    if (sortKey !== k) return <ArrowUpDown className="h-3 w-3 inline ml-1 opacity-40" />;
    return sortDir === "asc"
      ? <ArrowUp className="h-3 w-3 inline ml-1" />
      : <ArrowDown className="h-3 w-3 inline ml-1" />;
  }

  const totalLogins = projects.reduce((s, p) => s + (p.login_total ?? 0), 0);
  const totalUnique = projects.reduce((s, p) => s + (p.login_unique_users ?? 0), 0);
  const avgPerUser = totalUnique > 0 ? totalLogins / totalUnique : 0;
  const lastLogin = projects.reduce<string | null>(
    (acc, p) => (p.login_last_ts && (!acc || p.login_last_ts > acc) ? p.login_last_ts : acc),
    null,
  );
  const nextEnd = projects
    .map((p) => p.end_date)
    .filter(Boolean)
    .sort()[0] as string | undefined;

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="border border-border rounded-md bg-card overflow-hidden">
      <CollapsibleTrigger asChild>
        <button className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-surface transition-colors cursor-pointer">
          <ChevronRight className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${open ? "rotate-90" : ""}`} />
          <User className="h-4 w-4 shrink-0 text-primary" />
          <span className="min-w-0 flex-1 truncate text-sm font-medium">{owner?.email ?? "Okänd ägare"}</span>
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{projects.length} proj.</span>
          <span className={`shrink-0 inline-flex items-center gap-1 text-xs font-medium tabular-nums ${activeCount > 0 ? "text-success" : "text-muted-foreground"}`}>
            <CheckCircle2 className="h-3 w-3" />
            {activeCount}
          </span>
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 px-4 py-3 border-t border-border bg-surface/50 text-xs">
          <div>
            <dt className="text-muted-foreground">E-post</dt>
            <dd className="font-medium break-all">{owner?.email ?? "–"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Namn</dt>
            <dd className="font-medium break-all">{owner?.full_name || "–"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Inloggningar totalt</dt>
            <dd className="font-medium tabular-nums">{totalLogins}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Unika användare</dt>
            <dd className="font-medium tabular-nums">{totalUnique}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Snitt/användare</dt>
            <dd className="font-medium tabular-nums">{avgPerUser > 0 ? avgPerUser.toFixed(1) : "–"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Senaste inloggning</dt>
            <dd className="font-medium">{fmtRelative(lastLogin)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Närmaste slutdatum</dt>
            <dd className="font-medium">{nextEnd ? fmtDate(nextEnd) : "Inget angivet"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Aktiva / totalt</dt>
            <dd className="font-medium tabular-nums">{activeCount} / {projects.length}</dd>
          </div>
        </dl>
        <div className="overflow-x-auto border-t border-border">

          <table className="w-full text-sm">
            <thead className="bg-surface text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="text-left px-4 py-2 cursor-pointer select-none" onClick={() => toggleSort("name")}>Projekt<SortIcon k="name" /></th>
                <th className="text-left px-4 py-2">Status</th>
                <th className="text-left px-3 py-2">Integrationer</th>
                <th className="text-left px-3 py-2 whitespace-nowrap">Avbrutit / anledning</th>

                <th className="text-left px-3 py-2">Slutdatum</th>
                <th className="text-left px-3 py-2">Prenumeration</th>

                <th className="text-left px-3 py-2">Avtalsvillkor</th>
                <th className="text-right px-3 py-2 cursor-pointer select-none" onClick={() => toggleSort("users")}>Unika<SortIcon k="users" /></th>
                <th className="text-right px-3 py-2 cursor-pointer select-none" onClick={() => toggleSort("logins")}>Inloggningar<SortIcon k="logins" /></th>
                <th className="text-right px-3 py-2 cursor-pointer select-none" onClick={() => toggleSort("avg")}>Snitt/anv<SortIcon k="avg" /></th>
                <th className="text-left px-3 py-2 cursor-pointer select-none" onClick={() => toggleSort("last")}>Senaste<SortIcon k="last" /></th>
                <th className="text-left px-4 py-2">Skapad</th>
                <th className="text-right px-4 py-2">Åtgärder</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sorted.map((p) => {
                const busy = mutation.isPending && mutation.variables?.projectId === p.id;
                return (
                  <tr key={p.id}>
                    <td className="px-4 py-2">
                      <div className="font-medium flex items-center gap-2">{p.name}<SiteBadge value={(p as { site_brand?: string }).site_brand} /></div>
                      {p.address && <div className="text-xs text-muted-foreground">{p.address}</div>}
                      {p.sites && p.sites.length > 0 && (
                        <div className="mt-0.5 text-[11px] text-muted-foreground">
                          {sitesLabel(p.sites.length + 1)}: {[p, ...p.sites].map((x) => x.name).join(" · ")}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-2">
                      {p.active ? (
                        <span className="inline-flex items-center gap-1 text-success text-xs font-medium"><CheckCircle2 className="h-3 w-3" />Aktiv</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-muted-foreground text-xs"><AlertCircle className="h-3 w-3" />Inaktiv</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-xs whitespace-nowrap"><IntegrationCell {...p} /></td>
                    <td className="px-3 py-2 text-xs align-top">
                      <CancelCell {...p} />
                    </td>
                    <td className="px-3 py-2 text-xs whitespace-nowrap">
                      {p.end_date ? (
                        <span className={new Date(p.end_date) < new Date() ? "text-destructive font-medium" : ""}>
                          {fmtDate(p.end_date)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Inget angivet</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-xs whitespace-nowrap">
                      {p.cancel_at_period_end ? (
                        <span className="text-destructive font-medium">
                          Avaktiverad av kund
                          {p.current_period_end ? ` – t.o.m. ${fmtDate(p.current_period_end)}` : ""}
                        </span>
                      ) : p.stripe_subscription_id ? (
                        <span className="text-success">
                          Löpande
                          {p.current_period_end ? ` – förnyas ${fmtDate(p.current_period_end)}` : ""}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Ingen prenumeration</span>
                      )}
                    </td>

                    <td className="px-3 py-2 text-xs whitespace-nowrap">
                      {p.terms_version ? (
                        <span>
                          <span className="font-medium">v{p.terms_version}</span>
                          {p.terms_accepted_at ? (
                            <span className="text-muted-foreground"> – godkänd {fmtDate(p.terms_accepted_at)}</span>
                          ) : null}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Ej loggad (före {TERMS_VERSION})</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{p.login_unique_users}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{p.login_total}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                      {p.login_avg_per_user > 0 ? p.login_avg_per_user.toFixed(1) : "–"}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground text-xs whitespace-nowrap">{fmtRelative(p.login_last_ts)}</td>
                    <td className="px-4 py-2 text-muted-foreground">{fmtDate(p.created_at)}</td>
                    <td className="px-4 py-2">
                      <div className="flex flex-wrap justify-end gap-2">
                        {p.active ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => {
                              if (confirm(`Inaktivera ${p.name}?`))
                                mutation.mutate({ projectId: p.id, active: false });
                            }}
                          >
                            Inaktivera
                          </Button>
                        ) : (
                          <>
                          {(p as { site_brand?: string }).site_brand === "byggliggaren" && (
                            <Button size="sm" variant="outline" disabled={busy} onClick={() => {
                              if (confirm(`Aktivera ${p.name} kostnadsfritt i 7 dagar från nu?`)) {
                                mutation.mutate({ projectId: p.id, active: true, freeWeek: true });
                              }
                            }}>Aktivera 1 vecka</Button>
                          )}
                          <Button
                            size="sm"
                            disabled={busy}
                            onClick={() => {
                              if (confirm(`Aktivera ${p.name} kostnadsfritt i en månad?`))
                                mutation.mutate({ projectId: p.id, active: true, freeMonth: true });
                            }}
                          >
                            Aktivera 1 mån gratis
                          </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="border border-border rounded-md bg-card px-4 py-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-2xl font-semibold mt-0.5">{value}</div>
    </div>
  );
}
