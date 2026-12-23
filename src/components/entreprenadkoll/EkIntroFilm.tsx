import { Play } from "lucide-react";
import { useRef, useState } from "react";
import { canTrack } from "@/lib/consent";
import { trackEvent } from "@/lib/tracker";

export function EkIntroFilm({ filmUrl, posterUrl, captionsUrl }: { filmUrl: string; posterUrl: string; captionsUrl: string }) {
  const player = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  async function play() {
    try { await player.current?.play(); } catch { setFailed(true); }
  }
  return <section id="film" aria-labelledby="ek-film-title" className="mx-auto max-w-5xl scroll-mt-20 px-4 pb-6 sm:pb-8">
    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
      <h2 id="ek-film-title" className="text-xl font-semibold tracking-tight sm:text-2xl">En enklare vardag på 60 sekunder.</h2>
      <span className="text-xs text-muted-foreground">Powered by ElevenLabs</span>
    </div>
    <div className="relative overflow-hidden rounded-xl border border-border bg-landing-hero">
      <video ref={player} aria-label="Presentationsfilm om Entreprenadkoll" controls={started} playsInline preload="none" poster={posterUrl} width={1920} height={1080} className="aspect-video w-full"
        onError={() => setFailed(true)}
        onPlaying={async event => {
          setStarted(true); setFailed(false);
          const video = event.currentTarget;
          if (video.dataset["filmTracked"] || !(await canTrack())) return;
          if (video.dataset["filmTracked"]) return;
          video.dataset["filmTracked"] = "1";
          void trackEvent("film_started", "entreprenadkoll", { film: "introduction" });
          window.__lovableEvents?.track?.("project.film_started", { site: "entreprenadkoll", film: "introduction" });
        }}>
        <source src={filmUrl} type="video/mp4" />
        <track kind="captions" src={captionsUrl} srcLang="sv" label="Svenska" />
        Din webbläsare kan inte spela filmen. <a href={filmUrl}>Öppna filmen</a>.
      </video>
      {!started && <button type="button" aria-label="Spela filmen om Entreprenadkoll (60 sekunder)" onClick={() => { void play(); }} className="absolute inset-0 flex items-center justify-center bg-landing-hero/15 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-primary">
        <span className="ha-primary rounded-full px-5 py-3 shadow-lg"><Play size={22} fill="currentColor" aria-hidden="true" /> Se filmen · 60 s</span>
      </button>}
    </div>
    {failed && <p role="status" className="mt-2 text-sm text-muted-foreground">Filmen kunde inte startas. <a href={filmUrl} className="underline">Öppna filmen separat</a>.</p>}
  </section>;
}