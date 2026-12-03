/** Browser-safe: känner igen ett studsmejl (leveransrapport) och vilka adresser som definitivt inte tog emot utskicket. */
export type Bounce = { recipients: string[]; reason: string };

const DAEMON = /(^|[\s<"])(mailer-daemon|postmaster)\b/i;
const DELAY_SUBJECT = /\b(delay(ed)?|warning|försenad|försenat|still being retried)\b/i;
const ADDRESS = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;
const PERMANENT_TEXT = /\b5\d\d[ -]|\b5\.\d{1,3}\.\d{1,3}\b|user unknown|unknown user|no such (user|person|mailbox|recipient|address)|does not exist|mailbox (unavailable|not found)|(address|recipient) rejected|invalid recipient|account (is |has been )?disabled|NXDOMAIN|permanent (dns )?(error|failure)/i;

/** Leveransrapporter kommer från e-postserverns egen avsändare eller är märkta som leveransstatus. */
export function isBounceCandidate(m: { from: string; contentType?: string | null; failedRecipients?: string | null }) {
  return DAEMON.test(m.from) || /report-type\s*=\s*"?delivery-status/i.test(m.contentType ?? "") || !!m.failedRecipients?.trim();
}

const clean = (s: string) => s.replace(/\s+/g, " ").trim();

/**
 * Adresserna som studsat för gott, annars null. Bara definitiva fel räknas (Action: failed, status 5.x.x):
 * en försening eller ett tillfälligt fel (4.x.x) kan fortfarande levereras och får inte stryka leadet.
 */
export function parseBounce(raw: string, opts: { self: string; subject?: string }): Bounce | null {
  const text = raw.replace(/\r\n/g, "\n").replace(/\n[ \t]+/g, " ");
  const self = opts.self.trim().toLowerCase();
  const found = new Map<string, string>();
  const add = (address: string, reason: string) => {
    const email = address.trim().toLowerCase().replace(/[.,;:>]+$/, "");
    if (!email || email === self || /^(mailer-daemon|postmaster)@/.test(email)) return;
    if (!found.has(email)) found.set(email, clean(reason).slice(0, 160));
  };

  // 1. Standardrapporten: ett block per mottagare med Final-Recipient, Action och Status.
  let sawReport = false;
  for (const block of text.split(/\n\s*\n/)) {
    const recipients = [...block.matchAll(/^(?:final|original)-recipient:\s*(?:[\w-]+\s*;)?\s*<?([^\s<>;]+@[^\s<>;]+)>?/gim)].map((m) => m[1] ?? "");
    if (!recipients.length) continue;
    sawReport = true;
    const action = /^action:\s*([\w-]+)/im.exec(block)?.[1]?.toLowerCase();
    const status = /^status:\s*(\d)\.\d{1,3}\.\d{1,3}/im.exec(block)?.[1];
    if (action ? action !== "failed" : status !== "5") continue;
    if (status && status !== "5") continue;
    const diagnostic = /^diagnostic-code:\s*(?:[\w-]+\s*;)?\s*(.*)$/im.exec(block)?.[1] ?? "";
    for (const r of recipients) add(r, diagnostic || `Status ${/^status:\s*(\S+)/im.exec(block)?.[1] ?? "5.0.0"}`);
  }
  if (sawReport) return found.size ? { recipients: [...found.keys()], reason: [...found.values()][0] ?? "" } : null;

  if (DELAY_SUBJECT.test(opts.subject ?? "")) return null;
  const split = text.indexOf("\n\n");
  const head = split < 0 ? text : text.slice(0, split);
  const body = (split < 0 ? "" : text.slice(split)).slice(0, 6000);
  const permanent = PERMANENT_TEXT.exec(body);

  // 2. Servrar som anger adresserna i en egen rubrikrad skickar den bara vid definitiva fel.
  const failed = /^x-failed-recipients:\s*(.+)$/im.exec(head)?.[1];
  if (failed) for (const a of failed.match(ADDRESS) ?? []) add(a, permanent ? body.slice(permanent.index, permanent.index + 160) : "Mejlet kunde inte levereras");
  // 3. Rapporter i fri text: bara när texten själv säger att felet är definitivt.
  else if (permanent) for (const a of body.match(ADDRESS) ?? []) add(a, body.slice(permanent.index, permanent.index + 160));

  return found.size ? { recipients: [...found.keys()], reason: [...found.values()][0] ?? "" } : null;
}
