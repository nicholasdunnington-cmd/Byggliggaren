import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Trash2, Send, Building2 } from "lucide-react";
import { sendTransactionalEmail } from "@/lib/email/send";
import {
  adminListCompanyLeads,
  adminSearchCompanyLeads,
  adminUpdateCompanyLead,
  adminDeleteCompanyLead,
} from "@/lib/company-leads.functions";

const INDUSTRIES = [
  "Byggföretag och byggentreprenörer",
  "Elektriker",
  "VVS och rörfirmor",
  "Mark och anläggning",
  "Måleri",
  "Fordonsservice och verkstäder",
  "Restaurang, café och bar",
  "Frisör och skönhetsvård",
  "Redovisningsbyrå och bokföringsbyrå",
];

const SIZES = ["Alla storlekar", "1–9 anställda", "10–49 anställda", "50+ anställda"];

const OUTREACH_TEMPLATES = [
  { name: "outreach-satisfaction", label: "Nöjda med er personalliggare?" },
  { name: "fordonsservice-outreach", label: "Personalliggare fordonsservice" },
  { name: "redovisningsbyra-outreach", label: "Redovisningsbyrå – behov hos era kunder?" },
];

export function LeadFinder() {
  const qc = useQueryClient();
  const [industry, setIndustry] = useState(INDUSTRIES[0]);
  const [location, setLocation] = useState("");
  const [size, setSize] = useState(SIZES[0]);
  const [limit, setLimit] = useState(10);
  const [templateName, setTemplateName] = useState(OUTREACH_TEMPLATES[0].name);

  const leads = useQuery({
    queryKey: ["admin", "company-leads"],
    queryFn: () => adminListCompanyLeads(),
  });

  const search = useMutation({
    mutationFn: () =>
      adminSearchCompanyLeads({
        data: {
          industry,
          location: location.trim(),
          size: size === SIZES[0] ? "" : size,
          limit,
        },
      }),
    onSuccess: (res) => {
      toast.success(
        `${res.saved} nya företag sparade (${res.checked} granskade, ${res.withoutEmail} utan hittad e-post, ${res.duplicates} fanns redan).`,
      );
      qc.invalidateQueries({ queryKey: ["admin", "company-leads"] });
    },
    onError: (err: Error) => toast.error(err.message || "Sökningen misslyckades."),
  });

  const remove = useMutation({
    mutationFn: (id: string) => adminDeleteCompanyLead({ data: { id } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "company-leads"] }),
  });

  async function sendTo(id: string, email: string) {
    await sendTransactionalEmail({
      templateName,
      recipientEmail: email,
      idempotencyKey: `${templateName}-${email}-${Date.now()}`,
    });
    await adminUpdateCompanyLead({ data: { id, markEmailed: true, status: "contacted" } });
    qc.invalidateQueries({ queryKey: ["admin", "company-leads"] });
    qc.invalidateQueries({ queryKey: ["admin", "email-activity"] });
    toast.success(`Utskick skickat till ${email}`);
  }

  const rows = leads.data?.rows ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Building2 className="h-4 w-4" /> Hitta företag
        </CardTitle>
        <CardDescription>
          Söker upp företag i valfritt yrkesområde – lämna orten tom för att söka i hela
          Sverige. Stora rikstäckande firmor filtreras bort automatiskt. Plockar publika
          e-postadresser från företagens egna webbplatser; inget gissas.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            list="lead-industries"
            placeholder="Yrkesområde (fritext, t.ex. plattsättare)"
            value={industry}
            maxLength={120}
            onChange={(e) => setIndustry(e.target.value)}
          />
          <datalist id="lead-industries">
            {INDUSTRIES.map((i) => (
              <option key={i} value={i} />
            ))}
          </datalist>
          <Input
            placeholder="Ort/län – tomt = hela Sverige"
            value={location}
            maxLength={80}
            onChange={(e) => setLocation(e.target.value)}
          />
          <select
            value={size}
            onChange={(e) => setSize(e.target.value)}
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
          >
            {SIZES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <select
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="h-9 w-24 rounded-md border border-input bg-transparent px-3 text-sm"
            >
              {[5, 10, 15, 20].map((n) => (
                <option key={n} value={n}>
                  {n} st
                </option>
              ))}
            </select>
            <Button
              onClick={() => search.mutate()}
              disabled={search.isPending}
              className="shrink-0"
            >
              <Search className="mr-1.5 h-4 w-4" />
              {search.isPending ? "Söker…" : "Sök företag"}
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <span className="text-sm text-muted-foreground">Utskick som skickas från listan:</span>
          <select
            value={templateName}
            onChange={(e) => setTemplateName(e.target.value)}
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
          >
            {OUTREACH_TEMPLATES.map((t) => (
              <option key={t.name} value={t.name}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Inga sparade företag ännu. Gör en sökning ovan.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3">Företag</th>
                  <th className="py-2 pr-3">E-post</th>
                  <th className="py-2 pr-3">Ort</th>
                  <th className="py-2 pr-3">Bransch</th>
                  <th className="py-2 pr-3">Storlek</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3"></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-border align-top">
                    <td className="py-2 pr-3">
                      <div className="font-medium">{r.company_name}</div>
                      {r.website && (
                        <a
                          href={r.website}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-muted-foreground underline break-all"
                        >
                          {r.website.replace(/^https?:\/\//, "")}
                        </a>
                      )}
                    </td>
                    <td className="py-2 pr-3 break-all">{r.email}</td>
                    <td className="py-2 pr-3">{r.city ?? "—"}</td>
                    <td className="py-2 pr-3 text-muted-foreground">{r.industry ?? "—"}</td>
                    <td className="py-2 pr-3 text-muted-foreground">{r.size_hint ?? "—"}</td>
                    <td className="py-2 pr-3">
                      {r.last_emailed_at ? (
                        <Badge className="bg-green-500/15 text-green-600">kontaktad</Badge>
                      ) : (
                        <Badge className="bg-muted">ny</Badge>
                      )}
                    </td>
                    <td className="py-2 pr-3">
                      <div className="flex gap-1">
                        {r.email && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => sendTo(r.id, r.email!)}
                          >
                            <Send className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => remove.mutate(r.id)}
                          aria-label="Ta bort"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
