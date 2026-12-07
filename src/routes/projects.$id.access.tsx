import { createFileRoute, useParams } from "@tanstack/react-router";
import { askConfirm } from "@/components/ConfirmHost";
import { getSiteBrand } from "@/lib/site-brand";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { fetchProject } from "@/lib/queries";
import { PhonebookToggle } from "@/components/PhonebookToggle";
import { Button } from "@/components/ui/button";
import { CtaPill } from "@/components/CtaPill";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ShieldCheck, Trash2, UserPlus, Mail, Check, Clock, Eye } from "lucide-react";
import { toast } from "sonner";
import { useAppMode } from "@/lib/app-mode";
import { AppProjectAccessSettings } from "@/components/AppProjectAccessSettings";

export const Route = createFileRoute("/projects/$id/access")({
  head: () => ({ meta: [{ title: "Projektbehörigheter – Byggliggaren" }, { name: "description", content: "Hantera administratörer, visningsbehörigheter och appens projektroller." }, { property: "og:title", content: "Projektbehörigheter – Byggliggaren" }, { property: "og:description", content: "Tilldela och ta bort behörighet i projektet." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Access,
});

type Member = {
  id: string;
  invited_email: string;
  user_id: string | null;
  role: string;
  accepted_at: string | null;
  created_at: string;
};

function Access() {
  const nativeApp = useAppMode().native;
  const { id } = useParams({ from: "/projects/$id/access" });
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [viewerEmail, setViewerEmail] = useState("");
  const [viewerSubmitting, setViewerSubmitting] = useState(false);

  const { data: project } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });
  const { data: me } = useQuery({
    queryKey: ["me"],
    queryFn: async () => (await supabase.auth.getUser()).data.user,
  });
  const isOwner = !!me && project?.owner_id === me.id;

  const { data: members, refetch, isLoading } = useQuery({
    queryKey: ["project_members", id],
    queryFn: async (): Promise<Member[]> => {
      const { data, error } = await supabase
        .from("project_members")
        .select("id, invited_email, user_id, role, accepted_at, created_at")
        .eq("project_id", id)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  const admins = (members ?? []).filter((m) => m.role !== "viewer");
  const viewers = (members ?? []).filter((m) => m.role === "viewer");

  async function inviteWithRole(rawEmail: string, role: "admin" | "viewer", setBusy: (v: boolean) => void) {
    const value = rawEmail.trim().toLowerCase();
    if (!value || !value.includes("@")) {
      toast.error("Ange en giltig e-postadress");
      return false;
    }
    if (!me) return false;
    setBusy(true);
    const { error } = await supabase.from("project_members").insert({
      project_id: id,
      invited_email: value,
      invited_by: me.id,
      role,
    });
    setBusy(false);
    if (error) {
      if (error.code === "23505") toast.error("Den e-posten är redan inbjuden");
      else toast.error(error.message);
      return false;
    }
    toast.success("Inbjudan skapad. Personen får åtkomst nästa gång de loggar in.");
    refetch();
    return true;
  }

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    const ok = await inviteWithRole(email, "admin", setSubmitting);
    if (ok) setEmail("");
  }

  async function inviteViewer(e: React.FormEvent) {
    e.preventDefault();
    const ok = await inviteWithRole(viewerEmail, "viewer", setViewerSubmitting);
    if (ok) setViewerEmail("");
  }

  async function remove(memberId: string) {
    if (!(await askConfirm({ title: "Ta bort behörigheten?", description: "Personen kan inte längre öppna projektet.", confirmLabel: "Ta bort", destructive: true }))) return;
    const { error } = await supabase.from("project_members").delete().eq("id", memberId);
    if (error) return toast.error(error.message);
    toast.success("Borttagen");
    refetch();
  }

  const brandNow = getSiteBrand();
  const storedBrand = (project as { site_brand?: string } | undefined)?.site_brand;
  const isConstruction = brandNow !== "pizza" && brandNow !== "personalloggen" && storedBrand !== "pizza" && storedBrand !== "personalloggen";

  return (
    <div className="space-y-8 max-w-3xl">
      {isConstruction && project && <PhonebookToggle projectId={id} enabled={(project as any).phonebook_enabled === true} adminHint="När telefonboken är på ser incheckad personal listan i mobilen. Du som administratör når den alltid under Personer & företag → Telefonbok." />}
      <section>
        <h2 className="text-base font-semibold flex items-center gap-2 mb-1">
          <ShieldCheck className="h-4 w-4 text-muted-foreground" />
          Co-administratörer
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          {getSiteBrand() === "byggliggaren" ? "Bjud in andra personer att administrera detta projekt. De får samma rättigheter som du att hantera företag, personer och in-/utcheckningar." : "Bjud in andra personer att administrera verksamheten, t.ex. en restaurangchef. De får samma rättigheter som du att hantera personal, schema och in-/utcheckningar."}
        </p>

        {isOwner ? (
          <form onSubmit={invite} className="flex flex-col sm:flex-row gap-2 mb-6">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="invite-email" className="sr-only">E-postadress</Label>
              <Input
                id="invite-email"
                type="email"
                placeholder="namn@exempel.se"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <CtaPill type="submit" disabled={submitting} size="sm" leftIcon={<UserPlus className="h-3.5 w-3.5" />}>
              {submitting ? "Bjuder in…" : "Bjud in"}
            </CtaPill>
          </form>
        ) : (
          <p className="text-sm text-muted-foreground border border-dashed border-border rounded-md p-4 mb-6">
            Endast {getSiteBrand() === "byggliggaren" ? "projektets" : "verksamhetens"} ägare kan bjuda in eller ta bort co-administratörer.
          </p>
        )}

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Laddar…</p>
        ) : (
          <MemberTable
            rows={admins}
            isOwner={isOwner}
            onRemove={remove}
            emptyText="Inga co-administratörer än."
          />
        )}

        <p className="text-xs text-muted-foreground mt-4">
          Inbjudningar aktiveras automatiskt när den inbjudna personen loggar in med samma e-postadress. De behöver ett konto på {getSiteBrand() === "personalloggen" ? "restaurangboken.se" : getSiteBrand() === "pizza" ? "Pizzaregistret" : "Byggliggaren"}.
        </p>
      </section>

      {nativeApp && isConstruction ? <AppProjectAccessSettings projectId={id} isOwner={isOwner} /> : <section>
        <h2 className="text-base font-semibold flex items-center gap-2 mb-1">
          <Eye className="h-4 w-4 text-muted-foreground" />
          {getSiteBrand() === "byggliggaren" ? "Visningsbehörighet (byggherre m.fl.)" : "Visningsbehörighet (revisor m.fl.)"}
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          Bjud in t.ex. {getSiteBrand() === "byggliggaren" ? "byggherre, beställare" : "redovisningskonsult, delägare"} eller revisor med enbart läsbehörighet. De kan se {getSiteBrand() === "byggliggaren" ? "projektet, företag, personer" : "verksamheten, personalen"} och in-/utcheckningar{getSiteBrand() === "byggliggaren" ? " samt entreprenaddagboken när tillägget är aktivt" : ""} – men kan inte ändra, lägga till eller ta bort något.
        </p>

        {isOwner ? (
          <form onSubmit={inviteViewer} className="flex flex-col sm:flex-row gap-2 mb-6">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="viewer-email" className="sr-only">E-postadress</Label>
              <Input
                id="viewer-email"
                type="email"
                placeholder={getSiteBrand() === "byggliggaren" ? "byggherre@exempel.se" : "revisor@exempel.se"}
                value={viewerEmail}
                onChange={(e) => setViewerEmail(e.target.value)}
                required
              />
            </div>
            <CtaPill type="submit" disabled={viewerSubmitting} size="sm" leftIcon={<Eye className="h-3.5 w-3.5" />}>
              {viewerSubmitting ? "Bjuder in…" : "Bjud in som visning"}
            </CtaPill>
          </form>
        ) : (
          <p className="text-sm text-muted-foreground border border-dashed border-border rounded-md p-4 mb-6">
            Endast {getSiteBrand() === "byggliggaren" ? "projektets" : "verksamhetens"} ägare kan bjuda in eller ta bort visningsbehörigheter.
          </p>
        )}

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Laddar…</p>
        ) : (
          <MemberTable
            rows={viewers}
            isOwner={isOwner}
            onRemove={remove}
            emptyText="Ingen med enbart visningsbehörighet än."
          />
        )}
      </section>}
    </div>
  );
}

function MemberTable({
  rows,
  isOwner,
  onRemove,
  emptyText,
}: {
  rows: Member[];
  isOwner: boolean;
  onRemove: (id: string) => void;
  emptyText: string;
}) {
  if (rows.length === 0) {
    return (
      <p className="text-sm text-muted-foreground border border-dashed border-border rounded-md p-6 text-center">
        {emptyText}
      </p>
    );
  }
  return (
    <div className="border border-border rounded-md bg-card overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-surface text-left text-xs uppercase text-muted-foreground">
          <tr>
            <th className="px-4 py-2.5">E-post</th>
            <th className="px-4 py-2.5">Status</th>
            {isOwner && <th className="px-4 py-2.5 text-right">Åtgärd</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((m) => (
            <tr key={m.id}>
              <td className="px-4 py-3 font-medium">
                <span className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="break-all">{m.invited_email}</span>
                </span>
              </td>
              <td className="px-4 py-3 text-muted-foreground">
                {m.accepted_at ? (
                  <span className="inline-flex items-center gap-1.5 text-foreground">
                    <Check className="h-3.5 w-3.5 text-green-600" /> Aktiv
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" /> Väntar på inloggning
                  </span>
                )}
              </td>
              {isOwner && (
                <td className="px-4 py-3 text-right">
                  <Button variant="ghost" size="sm" onClick={() => onRemove(m.id)} aria-label="Ta bort">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
