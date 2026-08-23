import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Fragment, useMemo, useState } from "react";
import { adminSignupSources } from "@/lib/signup-sources.functions";
import { industryLabel, industryShort } from "@/lib/industry";

function fmtDate(iso: string | null) {
  if (!iso) return "–";
  return new Date(iso).toLocaleString("sv-SE", {
    year: "2-digit",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function SignupSources() {
  const fn = useServerFn(adminSignupSources);
  const [open, setOpen] = useState<string | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "signup-sources"],
    queryFn: () => fn({}),
    staleTime: 5 * 60_000,
  });

  const users = data?.users ?? [];

  const bySource = useMemo(() => {
    const m = new Map<string, number>();
    for (const u of users) m.set(u.source, (m.get(u.source) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [users]);

  const byIndustry = useMemo(() => {
    const m = new Map<string, number>();
    for (const u of users) m.set(u.industry, (m.get(u.industry) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [users]);

  const keywords = useMemo(() => {
    const m = new Map<string, number>();
    for (const u of users) if (u.keyword) m.set(u.keyword, (m.get(u.keyword) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [users]);

  return (
    <div className="border border-border rounded-md bg-card overflow-hidden">
      <div className="px-4 py-2.5 border-b border-border">
        <div className="text-sm font-medium">Så hittade registrerade användare hit</div>
        <div className="text-xs text-muted-foreground mt-0.5">
          Källa från första besöket per person (referrer + kampanjparametrar). Google lämnar inte ut
          organiska sökord – de syns i Search Console-listan nedan.
        </div>
      </div>

      {isLoading ? (
        <p className="px-4 py-3 text-sm text-muted-foreground">Laddar…</p>
      ) : users.length === 0 ? (
        <p className="px-4 py-3 text-sm text-muted-foreground">Ingen data</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3 px-4 py-3 border-b border-border">
            <div>
              <div className="text-xs font-medium text-muted-foreground mb-1.5">Kanaler</div>
              <ul className="space-y-1 text-sm">
                {bySource.map(([k, v]) => (
                  <li key={k} className="flex justify-between gap-3">
                    <span className="truncate">{k}</span>
                    <span className="tabular-nums text-muted-foreground text-xs">{v}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="text-xs font-medium text-muted-foreground mb-1.5">Branscher</div>
              <ul className="space-y-1 text-sm">
                {byIndustry.map(([k, v]) => (
                  <li key={k} className="flex justify-between gap-3">
                    <span className="truncate">{industryLabel(k)}</span>
                    <span className="tabular-nums text-muted-foreground text-xs">{v}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="text-xs font-medium text-muted-foreground mb-1.5">
                Kända sökord/kampanjord
              </div>
              {keywords.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Inga sökord loggade ännu (kräver annonsklick med utm_term eller gclid).
                </p>
              ) : (
                <ul className="space-y-1 text-sm">
                  {keywords.map(([k, v]) => (
                    <li key={k} className="flex justify-between gap-3">
                      <span className="truncate">{k}</span>
                      <span className="tabular-nums text-muted-foreground text-xs">{v}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface text-xs text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-2 font-medium">Person</th>
                  <th className="text-left px-2 py-2 font-medium">Registrerad</th>
                  <th className="text-left px-2 py-2 font-medium">Bransch</th>
                  <th className="text-left px-2 py-2 font-medium">Källa</th>
                  <th className="text-left px-4 py-2 font-medium">Sökord</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <Fragment key={u.user_id}>
                    <tr
                      className="border-b border-border/50 cursor-pointer hover:bg-surface"
                      onClick={() => setOpen(open === u.user_id ? null : u.user_id)}
                    >
                      <td className="px-4 py-2">
                        <div className="truncate max-w-[200px]">{u.full_name || u.email || "–"}</div>
                        {u.full_name && u.email && (
                          <div className="text-xs text-muted-foreground truncate max-w-[200px]">
                            {u.email}
                          </div>
                        )}
                      </td>
                      <td className="px-2 py-2 whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                        {fmtDate(u.created_at)}
                      </td>
                      <td className="px-2 py-2 whitespace-nowrap">
                        <span
                          className="inline-block px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-medium"
                          title={
                            industryLabel(u.industry) +
                            (u.industry_source === "project"
                              ? " · från registrerat projekt"
                              : u.industry_source === "landing"
                                ? " · gissad från landningssida"
                                : " · antagen (bygg)")
                          }
                        >
                          {industryShort(u.industry)}
                          {u.industry_source !== "project" && "*"}
                        </span>
                      </td>
                      <td className="px-2 py-2 whitespace-nowrap text-xs">{u.source}</td>
                      <td className="px-4 py-2 text-xs">
                        {u.keyword ? (
                          <span className="font-medium">{u.keyword}</span>
                        ) : (
                          <span className="text-muted-foreground italic">{u.keyword_note ?? "–"}</span>
                        )}
                      </td>
                    </tr>
                    {open === u.user_id && (
                      <tr className="border-b border-border/50 bg-surface/50">
                        <td colSpan={5} className="px-4 py-3 text-xs space-y-1">
                          <div>
                            <span className="text-muted-foreground">Första besök: </span>
                            {fmtDate(u.first_seen)}
                          </div>
                          <div>
                            <span className="text-muted-foreground">Bransch: </span>
                            {industryLabel(u.industry)}
                            {u.industry_source !== "project" && " (antagen)"}
                          </div>
                          <div>
                            <span className="text-muted-foreground">Landningssida: </span>
                            {u.landing_path ?? "–"}
                          </div>
                          <div className="break-all">
                            <span className="text-muted-foreground">Referrer: </span>
                            {u.referrer ?? "Direkt (ingen referrer)"}
                          </div>
                          <div>
                            <span className="text-muted-foreground">Kampanj: </span>
                            {u.campaign ?? "–"}
                            {u.medium ? ` · ${u.medium}` : ""}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
