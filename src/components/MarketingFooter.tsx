import { Link } from "@tanstack/react-router";
import { StickyMobileCta } from "@/components/StickyMobileCta";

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
        App ingår kostnadsfritt i priset · fungerar direkt i webbläsaren
      </div>

      <div>Valverick AB · 559573-1869 · Stockholm, Sverige</div>
      <div className="mt-1 flex flex-wrap justify-center gap-x-3 gap-y-1 px-4 text-[11px] text-muted-foreground/70">
        <Link to="/funktion" className="hover:text-foreground hover:underline">
          Så fungerar det
        </Link>
        <span>·</span>
        <Link to="/elektronisk-personalliggare" className="hover:text-foreground hover:underline">
          Elektronisk personalliggare
        </Link>
        <span>·</span>
        <Link to="/digital-personalliggare" className="hover:text-foreground hover:underline">
          Digital personalliggare
        </Link>
        <span>·</span>
        <Link to="/pris" className="hover:text-foreground hover:underline">
          Pris
        </Link>

        <span>·</span>
        <Link to="/gdpr" className="hover:text-foreground hover:underline">
          GDPR
        </Link>
        <span>·</span>
        <Link to="/terms" className="hover:text-foreground hover:underline">
          Användarvillkor
        </Link>
        <span>·</span>
        <Link to="/om-oss" className="hover:text-foreground hover:underline">
          Om oss
        </Link>
      </div>

      <div className="mt-3">
        <div className="text-[11px] font-semibold text-muted-foreground">Branscher</div>
        <div className="mt-1 flex flex-wrap justify-center gap-3 text-[11px] text-muted-foreground/70">
          <Link to="/personalliggare-bygg" className="hover:text-foreground hover:underline">
            Personalliggare bygg
          </Link>
          <span>·</span>
          <Link to="/personalliggare-elektriker" className="hover:text-foreground hover:underline">
            Elektriker
          </Link>
          <span>·</span>
          <Link to="/personalliggare-vvs" className="hover:text-foreground hover:underline">
            VVS
          </Link>
          <span>·</span>
          <Link to="/personalliggare-anlaggning" className="hover:text-foreground hover:underline">
            Anläggning
          </Link>
          <span>·</span>
          <Link to="/personalliggare-brf" className="hover:text-foreground hover:underline">
            Bostadsrättsförening
          </Link>
          <span>·</span>
          <Link to="/personalliggare-rot-id06" className="hover:text-foreground hover:underline">
            ROT och underentreprenörer
          </Link>
        </div>
      </div>



    </footer>
    <StickyMobileCta />
    </>
  );
}
