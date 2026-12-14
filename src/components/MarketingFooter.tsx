import { Link } from "@tanstack/react-router";
import { StickyMobileCta } from "@/components/StickyMobileCta";
import { StoreBadges } from "@/components/StoreBadges";
import { openCookieSettings } from "@/lib/consent";

// Länkrader: varje länk hålls hel på en rad, punktavgränsare läggs in med CSS
// så att inga lösa "·" hamnar sist på en rad vid radbrytning.
const ROW =
  "mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 text-[11px] text-muted-foreground/70 " +
  "[&>a:not(:last-child)]:after:ml-3 [&>a:not(:last-child)]:after:text-muted-foreground/40 [&>a:not(:last-child)]:after:content-['·']";
const LINK = "whitespace-nowrap hover:text-foreground hover:underline";

export function MarketingFooter() {
  return (
    <>
    <footer className="border-t border-border py-4 pb-24 md:pb-4 text-center text-xs text-muted-foreground bg-background">
      <a
        href="mailto:info@byggliggaren.com"
        className="block text-[11px] text-muted-foreground/60 hover:text-foreground hover:underline mb-1"
      >
        Kontakt: info@byggliggaren.com
      </a>
      <blockquote className="italic text-sm text-foreground mb-1">
        "Den smidiga personalliggaren – i webbläsare eller app"
      </blockquote>
      <div className="text-[11px] text-muted-foreground mb-1">
        Appen finns i App Store och ingår i priset · fungerar även direkt i webbläsaren
      </div>
      <div className="app-web-only my-3 flex justify-center">
        <StoreBadges showGooglePlay={false} />
      </div>

      <div>Valverick AB · 559573-1869 · Stockholm, Sverige</div>
      <div className={ROW}>
        <Link to="/funktion" className={LINK}>Så fungerar det</Link>
        <a href="/anvandarmanual.pdf" target="_blank" rel="noopener" className={LINK}>Användarmanual (PDF)</a>
        <Link to="/elektronisk-personalliggare" className={LINK}>Elektronisk personalliggare</Link>
        <Link to="/digital-personalliggare" className={LINK}>Digital personalliggare</Link>
        <Link to="/personalliggare-app" className={LINK}>Personalliggare som app</Link>
        <Link to="/pris" className={LINK}>Pris</Link>
        <Link to="/gdpr" className={LINK}>GDPR</Link>
        <Link to="/terms" className={LINK}>Användarvillkor</Link>
        <Link to="/om-oss" className={LINK}>Om oss</Link>
        <button type="button" onClick={openCookieSettings} className={`${LINK} text-left`}>Cookie-inställningar</button>
      </div>

      <div className="mt-3">
        <div className="text-[11px] font-semibold text-muted-foreground">Branscher</div>
        <div className={ROW}>
          <Link to="/personalliggare-bygg" className={LINK}>Personalliggare bygg</Link>
          <Link to="/personalliggare-elektriker" className={LINK}>Elektriker</Link>
          <Link to="/personalliggare-vvs" className={LINK}>VVS</Link>
          <Link to="/personalliggare-snickare" className={LINK}>Snickare</Link>
          <Link to="/personalliggare-malare" className={LINK}>Målare</Link>
          <Link to="/personalliggare-plattsattare" className={LINK}>Plattsättare</Link>
          <Link to="/personalliggare-taklaggare" className={LINK}>Takläggare</Link>
          <Link to="/personalliggare-fasad" className={LINK}>Fasad</Link>
          <Link to="/personalliggare-rivning" className={LINK}>Rivning</Link>
          <Link to="/personalliggare-markarbeten" className={LINK}>Markarbeten</Link>
          <Link to="/personalliggare-anlaggning" className={LINK}>Anläggning</Link>
          <Link to="/personalliggare-brf" className={LINK}>Bostadsrättsförening</Link>
          <Link to="/personalliggare-rot" className={LINK}>ROT och underentreprenörer</Link>
        </div>
      </div>

      <div className="mt-3">
        <div className="text-[11px] font-semibold text-muted-foreground">Fler branscher vi stödjer</div>
        <div className={ROW}>
          <Link to="/personalliggare-for" className={LINK}>Alla branscher</Link>
          <Link to="/personalliggare-for/restaurang" className={LINK}>Restaurang</Link>
          <Link to="/personalliggare-for/frisor" className={LINK}>Frisör</Link>
          <Link to="/personalliggare-for/fordonsservice" className={LINK}>Fordonsservice</Link>
          <Link to="/personalliggare-for/livsmedelsgrossist" className={LINK}>Livsmedelsgrossist</Link>
          <Link to="/personalliggare-for/tvatteri" className={LINK}>Tvätteri</Link>
          <a href="https://pizzaregistret.se/" className={LINK} title="Elektronisk personalliggare för pizzeria – Pizzaregistret">Personalliggare pizzeria – pizzaregistret.se</a>
          <a href="https://restaurangboken.se/" className={LINK} title="Schema, tid och personalliggare för caféer och restauranger – restaurangboken.se">Schema & personalliggare café – restaurangboken.se</a>
        </div>
      </div>




    </footer>
    <StickyMobileCta />
    </>
  );
}
