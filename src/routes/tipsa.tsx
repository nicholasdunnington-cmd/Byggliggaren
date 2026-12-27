import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getSiteBrand } from "@/lib/site-brand";
import { readAppMode } from "@/lib/app-mode";
import { appInvitationLinks, appRecommendation } from "@/lib/app-recommend";

export const Route = createFileRoute("/tipsa")({
  ssr: false,
  beforeLoad: () => {
    if (getSiteBrand() === "pizza" || !readAppMode().native) throw redirect({ to: "/projekt" });
  },
  head: () => {
    const { name } = appRecommendation(getSiteBrand() === "personalloggen");
    const title = `Tipsa en vän – ${name}`;
    const description = `Tipsa en vän om ${name} via SMS eller mejl och betygsätt appen.`;
    return { meta: [{ title }, { name: "description", content: description }, { name: "robots", content: "noindex" }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] };
  },
  component: TipsPage,
});

function TipsPage() {
  const [restaurant] = useState(() => getSiteBrand() === "personalloggen");
  const brand = appRecommendation(restaurant);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState(brand.message);
  const links = appInvitationLinks(restaurant, phone, email, message);
  return <AppShell><div className="app-tips mx-auto max-w-xl space-y-5">
    <div><h1 className="text-2xl font-semibold tracking-tight">Tipsa en vän</h1><p className="mt-1 text-sm text-muted-foreground">Känner du någon som kan ha nytta av {brand.name}? Skicka ett personligt tips.</p></div>
    <section aria-label="Inbjudan" className="rounded-lg border border-border bg-card p-4">
      <form className="grid gap-3" onSubmit={e => e.preventDefault()}>
        <div className="grid gap-1.5"><Label htmlFor="tips-phone">Vännens mobilnummer</Label><Input id="tips-phone" type="tel" autoComplete="tel" placeholder="För SMS" value={phone} onChange={e => setPhone(e.target.value)} /></div>
        <div className="grid gap-1.5"><Label htmlFor="tips-email">Vännens e-post</Label><Input id="tips-email" type="email" autoComplete="email" placeholder="För mejl" value={email} onChange={e => setEmail(e.target.value)} /></div>
        <div className="grid gap-1.5"><Label htmlFor="tips-message">Meddelande</Label><Textarea id="tips-message" rows={3} maxLength={600} value={message} onChange={e => setMessage(e.target.value)} /></div>
        <p className="text-xs text-muted-foreground">Ett kontaktfält räcker. Du skickar själv från ditt SMS- eller mejlprogram. Vi sparar inte vännens kontaktuppgifter.</p>
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" className="app-tips-primary min-h-11" disabled={phone.replace(/\D/g, "").length < 6} onClick={() => { window.location.href = links.sms; }}>Öppna SMS</Button>
          <Button type="button" variant="outline" className="min-h-11" disabled={!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())} onClick={() => { window.location.href = links.email; }}>Öppna mejl</Button>
        </div>
        <Button type="button" variant="link" onClick={async () => { try { await navigator.clipboard.writeText(links.body); toast.success("Inbjudan kopierad"); } catch { toast.error("Kunde inte kopiera. Använd SMS eller mejl."); } }}>Kopiera inbjudan</Button>
      </form>
    </section>
    <section aria-labelledby="tips-review-title" className="rounded-lg border border-border bg-card p-4 space-y-3">
      <h2 id="tips-review-title" className="text-lg font-semibold">Betygsätt appen</h2>
      <p className="text-sm text-muted-foreground">Berätta gärna vad du tycker om {brand.name}. Betyg är frivilliga och ger ingen belöning.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {brand.stores.googlePlay && <Button asChild variant="outline" className="min-h-11"><a href={brand.stores.googlePlay} target="_blank" rel="noopener noreferrer">Betygsätt på Google Play</a></Button>}
        {brand.stores.appStore && <Button asChild variant="outline" className="min-h-11"><a href={`${brand.stores.appStore}?action=write-review`} target="_blank" rel="noopener noreferrer">Betygsätt på App Store</a></Button>}
      </div>
    </section>
  </div></AppShell>;
}