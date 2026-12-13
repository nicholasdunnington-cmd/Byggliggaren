import film from "@/assets/restaurangboken-introduktion-60s-v3.mp4.asset.json";
import poster from "@/assets/restaurangboken-film-poster-v3.jpg.asset.json";
import captions from "@/assets/restaurangboken-svenska.vtt.asset.json";

export function RestaurantIntroFilm() {
  return (
    <section id="film" className="scroll-mt-20 space-y-3" aria-labelledby="restaurant-film-title">
      <h2 id="restaurant-film-title" className="text-2xl tracking-tight">Restaurangboken på 60 sekunder</h2>
      <p className="text-muted-foreground">
        Se hur schema, stämpling och egenkontroll förenklar vardagen – och välj vilka delar ni använder.
      </p>
      <video
        aria-label="Presentationsfilm om Restaurangboken"
        controls
        playsInline
        preload="none"
        poster={poster.url}
        width={1920}
        height={1080}
        className="aspect-video w-full rounded-xl border border-border bg-landing-hero shadow-lg"
      >
        <source src={film.url} type="video/mp4" />
        <track kind="captions" src={captions.url} srcLang="sv" label="Svenska" />
        Din webbläsare kan inte spela filmen. <a href={film.url}>Öppna filmen</a>.
      </video>
    </section>
  );
}