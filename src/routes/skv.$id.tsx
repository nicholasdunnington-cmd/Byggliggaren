import { createFileRoute, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { downloadSkvShare } from "@/utils/skv.functions";
import { Button } from "@/components/ui/button";
import { MarketingCheck } from "@/components/MarketingCheck";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FileDown, Lock } from "lucide-react";
import logo from "@/assets/logo.jpeg";
import { toast } from "sonner";

export const Route = createFileRoute("/skv/$id")({
  component: SkvDownloadPage,
  head: () => ({
    meta: [
      { title: "Personalliggare – Skatteverket" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function SkvDownloadPage() {
  const { id } = useParams({ from: "/skv/$id" });
  const fetchShare = useServerFn(downloadSkvShare);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      const { url } = await fetchShare({ data: { id, password: password.trim().toUpperCase() } });
      window.location.href = url;
    } catch (err: any) {
      toast.error(err?.message ?? "Kunde inte hämta filen");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-background px-4 py-12">
      <img src={logo} alt="Byggliggaren" className="h-12 w-auto object-contain mb-6" />
      <div className="w-full max-w-md border border-border bg-card rounded-lg p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-1">
          <Lock className="h-4 w-4 text-muted-foreground" />
          <h1 className="text-lg font-semibold">Personalliggare</h1>
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          Ange lösenordet du fått muntligen för att hämta filen.
        </p>

        <div className="rounded-md bg-muted/40 border border-border/60 p-3 mb-5">
          <p className="text-xs font-medium text-foreground mb-2">Filen innehåller:</p>
          <ul className="space-y-1.5">
            {[
              "Personalliggare i Skatteverkets XML-format",
              "Alla in- och utcheckningar för vald period",
              "Projekt- och företagsuppgifter",
              "Klar att lämnas vid kontroll",
            ].map((t) => (
              <li key={t} className="flex items-start gap-2 text-xs text-muted-foreground">
                <MarketingCheck />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="pwd">Lösenord</Label>
            <Input
              id="pwd"
              autoFocus
              autoComplete="off"
              value={password}
              onChange={(e) => setPassword(e.target.value.toUpperCase())}
              maxLength={10}
              placeholder="5 tecken"
              className="font-mono tracking-widest uppercase"
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading || password.trim().length < 3}>
            <FileDown className="h-4 w-4 mr-1.5" />
            {loading ? "Hämtar…" : "Hämta fil"}
          </Button>
        </form>
        <p className="text-xs text-muted-foreground mt-5">
          Länken är giltig i 14 dagar från att den skapades.
        </p>
      </div>
    </main>
  );
}
