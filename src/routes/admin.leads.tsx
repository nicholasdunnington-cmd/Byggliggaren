import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ADMIN_LEAD_LISTS, ADMIN_SITES, type AdminLeadList } from "@/lib/admin-nav";
import { LEAD_SOURCES, sourceMatch } from "@/lib/lead-followups";

export const Route = createFileRoute("/admin/leads")({
  head: () => ({ meta: [{ title: "Leads – Superadmin" }, { name: "robots", content: "noindex" }] }),
  component: LeadsOverview,
});

/** Okontaktade leads med e-post som inte kryssats bort, räknat i databasen per lista. */
async function countUncontacted(list: AdminLeadList) {
  let total = 0;
  for (const source of list.sources) {
    const def = LEAD_SOURCES[source];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let query = (supabase as any).from(def.table).select(def.idCol, { count: "exact", head: true })
      .is(def.contactedCol, null).is("dismissed_at", null).not("email", "is", null);
    if ("stage" in def && def.stage) query = query.eq("stage", def.stage);
    for (const [col, value] of Object.entries(sourceMatch(source))) query = query.eq(col, value);
    const { count, error } = await query;
    if (error) throw new Error(error.message);
    total += count ?? 0;
  }
  return total;
}

function LeadCount({ list }: { list: AdminLeadList }) {
  const { data, isError, isPending } = useQuery({ queryKey: ["admin", "lead-count", list.path], queryFn: () => countUncontacted(list), staleTime: 60_000 });
  if (isPending) return <span className="text-sm text-muted-foreground">…</span>;
  if (isError) return <span className="text-sm text-muted-foreground">Kunde inte räknas</span>;
  return <span className="text-sm text-muted-foreground"><span className="font-semibold tabular-nums text-foreground">{(data ?? 0).toLocaleString("sv-SE")}</span> okontaktade med e-post</span>;
}

function LeadsOverview() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Leads</h1>
        <p className="text-sm text-muted-foreground">Alla leadslistor på ett ställe. Välj en lista för att söka, hämta nya och mejla.</p>
      </div>
      {ADMIN_SITES.map((site) => (
        <section key={site.id} aria-labelledby={`leads-${site.id}`} className="space-y-2">
          <h2 id={`leads-${site.id}`} className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{site.label}</h2>
          <ul className="divide-y divide-border rounded-md border border-border bg-card">
            {ADMIN_LEAD_LISTS.filter((l) => l.sites.includes(site.id)).map((list) => (
              <li key={list.path}>
                <Link to={list.path} className="grid min-h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-2 hover:bg-surface">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{list.label}</span>
                    <LeadCount list={list} />
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
