import logo from "@/assets/entreprenadkoll-email-logo.png.asset.json";
import { entreprenadkollPagesAllowed, isEntreprenadkollHost, isEntreprenadkollWorkPath } from "@/lib/entreprenadkoll-host";

/** Browser-safe: what marks a mail as Entreprenadkoll's own. */
export const EK_ORIGIN = "https://entreprenadkoll.se";
/** The all-yellow logo with black EK and black text, as an absolute address for mail. */
export const EK_MAIL_LOGO_URL = `${EK_ORIGIN}${logo.url}`;
export const EK_MAIL_FROM_NAME = "Entreprenadkoll";

const target = (raw: string): URL | null => {
  try { return new URL(raw); } catch { return null; }
};

/** The sign-in started on Entreprenadkoll: the link returns to its domain, or to its own pages on a preview host. */
export function isEntreprenadkollAuthUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const first = target(url);
  const back = first?.searchParams.get("redirect_to");
  return [first, back ? target(back) : null].some((u) =>
    !!u && (isEntreprenadkollHost(u.host) || (entreprenadkollPagesAllowed(u.host) && isEntreprenadkollWorkPath(u.pathname))));
}

/** Mail already written in Entreprenadkoll's own look must not be recoloured for another brand. */
export function isEntreprenadkollMail(from: string | null | undefined): boolean {
  return (from ?? "").trim().startsWith(`${EK_MAIL_FROM_NAME} <`);
}
