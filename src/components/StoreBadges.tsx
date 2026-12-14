import appStoreBadge from "@/assets/app-store-marke-sv.svg.asset.json";
import googlePlayBadge from "@/assets/google-play-marke-sv.png.asset.json";
import { BYGGLIGGAREN_STORE_LINKS, type StoreLinks } from "@/lib/app-store-links";

/** Apples och Googles officiella hämtningsmärken, oförändrade. Länkas först när appen finns i butiken. */
export function StoreBadges({ links = BYGGLIGGAREN_STORE_LINKS, showGooglePlay = true }: { links?: StoreLinks; showGooglePlay?: boolean }) {
  const { appStore, googlePlay } = links;
  const apple = <img src={appStoreBadge.url} alt="Hämta i App Store" width={132} height={44} className="h-11 w-auto" />;
  const google = <img src={googlePlayBadge.url} alt="Ladda ned på Google Play" width={148} height={44} className="h-11 w-auto" />;
  return (
    <div className="flex flex-wrap items-center gap-3">
      {appStore ? <a href={appStore} target="_blank" rel="noopener noreferrer">{apple}</a> : apple}
      {showGooglePlay && (googlePlay ? <a href={googlePlay} target="_blank" rel="noopener noreferrer">{google}</a> : google)}
    </div>
  );
}
