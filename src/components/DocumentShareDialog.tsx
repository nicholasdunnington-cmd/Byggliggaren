import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { Share2, Loader2, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createDocumentShare } from "@/lib/documents.functions";
import { AUTHORITIES, SHARE_DEFAULT_DAYS, formatDate } from "@/lib/documents.shared";

/** Knapp + dialog för att skapa en läsbar, tidsbegränsad delning till myndighet. */
export function DocumentShareDialog({
  projectId,
  className,
  variant = "default",
}: {
  projectId: string;
  className?: string;
  variant?: "default" | "outline";
}) {
  const qc = useQueryClient();
  const share = useServerFn(createDocumentShare);
  const [open, setOpen] = useState(false);
  const [authority, setAuthority] = useState("skatteverket");
  const [method, setMethod] = useState<"qr" | "email">("qr");
  const [email, setEmail] = useState("");
  const [days, setDays] = useState(String(SHARE_DEFAULT_DAYS));
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ url: string; expiresAt: string } | null>(null);

  async function create() {
    if (busy) return;
    setBusy(true);
    try {
      const res = await share({
        data: { projectId, authority, method, email, days: Number(days) || SHARE_DEFAULT_DAYS },
      });
      setResult({ url: res.url, expiresAt: res.expiresAt });
      toast.success(method === "email" ? "Länken har skickats" : "Delningslänk skapad");
      await qc.invalidateQueries({ queryKey: ["project-documents", projectId] });
    } catch (err: any) {
      toast.error(err?.message ?? "Kunde inte skapa delning");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        variant={variant}
        className={`h-11 gap-1.5 ${className ?? ""}`}
        onClick={() => {
          setResult(null);
          setOpen(true);
        }}
      >
        <Share2 className="h-4 w-4" /> Dela med myndighet
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Dela med myndighet</DialogTitle>
            <DialogDescription>
              Länken är läsbar, tidsbegränsad och visar dokumenten som de ser ut nu.
            </DialogDescription>
          </DialogHeader>

          {result ? (
            <div className="space-y-3">
              <div className="flex justify-center rounded-md border border-border bg-white p-4">
                <QRCodeSVG value={result.url} size={180} level="M" />
              </div>
              <p className="break-all text-xs text-muted-foreground">{result.url}</p>
              <p className="text-xs text-muted-foreground">
                Giltig till och med {formatDate(result.expiresAt)}.
              </p>
              <Button
                variant="outline"
                className="h-11 w-full gap-1.5"
                onClick={() => {
                  navigator.clipboard?.writeText(result.url);
                  toast.success("Länken är kopierad");
                }}
              >
                <Copy className="h-4 w-4" /> Kopiera länk
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>Myndighet</Label>
                <Select value={authority} onValueChange={setAuthority}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {AUTHORITIES.map((a) => (
                      <SelectItem key={a.value} value={a.value}>
                        {a.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Delningssätt</Label>
                <Select value={method} onValueChange={(v) => setMethod(v as "qr" | "email")}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="qr">QR-kod på plats</SelectItem>
                    <SelectItem value="email">E-post till inspektören</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {method === "email" && (
                <div className="space-y-1.5">
                  <Label htmlFor="insp-share-email">E-postadress</Label>
                  <Input
                    id="insp-share-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="inspektor@myndighet.se"
                  />
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="insp-share-days">Giltighet (dagar)</Label>
                <Input
                  id="insp-share-days"
                  type="number"
                  min={1}
                  max={90}
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
                />
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Stäng
            </Button>
            {!result && (
              <Button onClick={create} disabled={busy}>
                {busy ? (
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                ) : (
                  <Share2 className="h-4 w-4 mr-1.5" />
                )}
                Skapa delning
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
