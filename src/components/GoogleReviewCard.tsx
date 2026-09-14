import {
  AVERAGE_RATING,
  GOOGLE_REVIEWS,
  GOOGLE_REVIEWS_URL,
  REVIEW_COUNT,
} from "@/data/google-reviews";

/** Visar snittbetyg samt den första (senaste) Google-recensionen i text. */
export function GoogleReviewCard({ className = "" }: { className?: string }) {
  const first = GOOGLE_REVIEWS[0];
  if (!first) return null;

  return (
    <div className={`rounded-2xl border bg-card p-5 ${className}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-accent text-lg leading-none" aria-hidden="true">
          ★★★★★
        </span>
        <span className="text-sm font-semibold">
          {AVERAGE_RATING.toString().replace(".", ",")} av 5
        </span>
        <span className="text-sm text-muted-foreground">
          · {REVIEW_COUNT} {REVIEW_COUNT === 1 ? "recension" : "recensioner"} på Google
        </span>
      </div>
      <blockquote className="mt-3 text-base">&rdquo;{first.body}&rdquo;</blockquote>
      <div className="mt-2 text-sm text-muted-foreground">{first.author}, Google-recension</div>
      <a
        href={GOOGLE_REVIEWS_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-block text-sm font-medium text-primary underline"
      >
        Läs och skriv recensioner på Google
      </a>
    </div>
  );
}
