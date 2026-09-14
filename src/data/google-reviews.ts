export type GoogleReview = {
  author: string;
  rating: number;
  body: string;
};

export const GOOGLE_REVIEWS_URL =
  "https://www.google.se/search?ibp=gwp;0,7&q=Byggliggaren.com&ludocid=8022238724288866023&lsig=AB86z5W-7vC8gdJryPEYSfPf13_i#lkt=LocalPoiReviews";

/** Verkliga Google-recensioner. Första posten visas i text på sidorna, alla ingår i structured data. */
export const GOOGLE_REVIEWS: GoogleReview[] = [
  {
    author: "Marcus Ahlin",
    rating: 5,
    body: "Smidigt! Tar bort admin, också bra med flera språk",
  },
  {
    author: "Korosh S",
    rating: 5,
    body: "Fungerar som det skall - inga krusiduller",
  },
];

export const REVIEW_COUNT = GOOGLE_REVIEWS.length;

export const AVERAGE_RATING =
  Math.round((GOOGLE_REVIEWS.reduce((s, r) => s + r.rating, 0) / REVIEW_COUNT) * 10) / 10;

export function aggregateRatingJsonLd() {
  return {
    "@type": "AggregateRating",
    ratingValue: String(AVERAGE_RATING),
    bestRating: "5",
    reviewCount: String(REVIEW_COUNT),
  };
}

export function reviewsJsonLd() {
  return GOOGLE_REVIEWS.map((r) => ({
    "@type": "Review",
    reviewRating: { "@type": "Rating", ratingValue: String(r.rating), bestRating: "5" },
    author: { "@type": "Person", name: r.author },
    publisher: { "@type": "Organization", name: "Google" },
    reviewBody: r.body,
  }));
}
