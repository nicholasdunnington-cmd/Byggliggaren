import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { fetchCheckIns } from "@/lib/queries";
import { computeLivePresence, formatTime } from "@/lib/presence";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/projects/$id/live")({
  component: Live,
});

function Live() {
  const { id } = useParams({ from: "/projects/$id/live" });
  const { data, refetch } = useQuery({ queryKey: ["checkins", id], queryFn: () => fetchCheckIns(id) });

  useEffect(() => {
    const ch = supabase
      .channel("live-" + id)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "check_ins", filter: `project_id=eq.${id}` }, () => refetch())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [id, refetch]);

  const onSite = computeLivePresence(data ?? []);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">På plats</h2>
        <span className="text-sm text-muted-foreground">{onSite.length} person{onSite.length === 1 ? "" : "er"}</span>
      </div>
      {onSite.length === 0 ? (
        <p className="text-sm text-muted-foreground border border-dashed border-border rounded-md p-8 text-center">Ingen incheckad just nu.</p>
      ) : (
        <ul className="border border-border rounded-md bg-card divide-y divide-border">
          {onSite.map((p) => (
            <li key={p.id} className="px-4 py-3 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="font-medium truncate">{p.name}</div>
                <div className="text-sm text-muted-foreground truncate">{p.company} · {p.role || "—"}</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-muted-foreground">IN</div>
                <div className="text-sm font-mono">{formatTime(p.inTime)}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
