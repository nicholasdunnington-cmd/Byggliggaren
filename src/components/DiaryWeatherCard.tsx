import { diaryWeatherSummary, type DiaryWeatherFacts } from '@/lib/diary-weather';

/** Weather is secondary to the diary, using the same station-only summary as the PDF. */
export function DiaryWeatherCard({ facts }: { facts: DiaryWeatherFacts }) {
  return (
    <p className="text-sm leading-relaxed text-muted-foreground" aria-label="Väder">{diaryWeatherSummary(facts)}</p>
  );
}
