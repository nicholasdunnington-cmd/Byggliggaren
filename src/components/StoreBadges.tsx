import appStoreBadge from "@/assets/app-store-marke-sv.svg.asset.json";
import googlePlayBadge from "@/assets/google-play-marke-sv.png.asset.json";
import { BYGGLIGGAREN_STORE_LINKS, type StoreLinks } from "@/lib/app-store-links";

/** Apples och Googles officiella hämtningsmärken, oförändrade. Länkas först när appen finns i butiken. */
export function StoreBadges({ links = BYGGLIGGAREN_STORE_LINKS, showGooglePlay = true }: { links?: StoreLinks; showGooglePlay?: boolean }) {
  const { appStore, googlePlay } = links;
  const apple = <img src={appStoreBadge.url} alt="Hämta i App Store" width={120} height={40} className="block h-10 w-auto" />;
  const google = <img src={googlePlayBadge.url} alt="Ladda ned på Google Play" width={135} height={40} className="block h-10 w-auto" />;
  const linkClass = "inline-flex min-h-11 shrink-0 items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {appStore ? <a href={appStore} target="_blank" rel="noopener noreferrer" className={linkClass}>{apple}</a> : apple}
      {showGooglePlay && (googlePlay ? <a href={googlePlay} target="_blank" rel="noopener noreferrer" className={linkClass}>{google}</a> : google)}
    </div>
  );
}
