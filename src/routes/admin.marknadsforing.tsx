import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getMarketingDashboards, saveMarketingDashboards } from "@/lib/admin-settings.functions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ExternalLink } from "lucide-react";

export const Route = createFileRoute("/admin/marknadsforing")({
  head: () => ({ meta: [{ title: "Marknadsföring – Admin" }, { name: "robots", content: "noindex" }] }),
  component: MarketingPage,
});

function looksLikeEmbed(url: string) {
  return url.includes("lookerstudio.google.com/embed/");
}

function MarketingPage() {
  const load = useServerFn(getMarketingDashboards);
  const save = useServerFn(saveMarketingDashboards);
  const [ga4, setGa4] = useState("");
  const [ads, setAds] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    load({}).then((r) => {
      setGa4(r.ga4_url);
      setAds(r.ads_url);
      setLoading(false);
    });
  }, [load]);

  async function onSave() {
    setSaving(true);
    try {
      await save({ data: { ga4_url: ga4, ads_url: ads } });
      toast.success("Sparat");
    } catch (e: any) {
      toast.error(e?.message ?? "Kunde inte spara");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Marknadsföring</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Bädda in Looker Studio-dashboards för Google Analytics (GA4) och Google Ads.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Dashboard-URL:er</CardTitle>
          <CardDescription>
            Skapa en gratis dashboard på{" "}
            <a
              href="https://lookerstudio.google.com"
              target="_blank"
              rel="noreferrer"
              className="text-primary inline-flex items-center gap-1 hover:underline"
            >
              lookerstudio.google.com <ExternalLink className="h-3 w-3" />
            </a>
            , koppla GA4 (G-4C0CYCLHKS) resp. Google Ads, klicka <em>Dela → Bädda in rapport</em>{" "}
            och klistra in URL:en (måste innehålla <code>/embed/</code>).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">GA4 (Besökare) – embed-URL</label>
            <Input
              value={ga4}
              onChange={(e) => setGa4(e.target.value)}
              placeholder="https://lookerstudio.google.com/embed/reporting/..."
              disabled={loading}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Google Ads – embed-URL</label>
            <Input
              value={ads}
              onChange={(e) => setAds(e.target.value)}
              placeholder="https://lookerstudio.google.com/embed/reporting/..."
              disabled={loading}
            />
          </div>
          <div>
            <Button onClick={onSave} disabled={saving || loading}>
              {saving ? "Sparar…" : "Spara"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <DashboardFrame title="Google Analytics (GA4)" url={ga4} />
      <DashboardFrame title="Google Ads" url={ads} />
    </div>
  );
}

function DashboardFrame({ title, url }: { title: string; url: string }) {
  const valid = url && looksLikeEmbed(url);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {url && !valid && (
          <CardDescription className="text-destructive">
            URL:en ser inte ut som en Looker Studio embed-URL (ska innehålla <code>/embed/</code>).
          </CardDescription>
        )}
      </CardHeader>
      <CardContent>
        {valid ? (
          <div className="aspect-video w-full overflow-hidden rounded-md border border-border bg-muted">
            <iframe
              src={url}
              title={title}
              className="h-full w-full"
              frameBorder={0}
              allowFullScreen
              sandbox="allow-storage-access-by-user-activation allow-scripts allow-same-origin allow-popups"
            />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Ingen dashboard inställd än.</p>
        )}
      </CardContent>
    </Card>
  );
}
