import { outreachMediaLines, outreachMediaLinkLabel } from "@/lib/outreach-media";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQuery } from "@tanstack/react-query";
import { adminListEmailActivity, adminScheduledEmailQueue } from "@/lib/admin-emails.functions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Mail, Clock, Send, Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { sendTransactionalEmail } from "@/lib/email/send";
import { adminListRecommendations } from "@/lib/recommendations.functions";
import { adminRenderEmailTemplate } from "@/lib/email-templates.functions";
import { LeadFinder } from "@/components/admin/LeadFinder";
import { MediaPitches } from "@/components/admin/MediaPitches";
import { PartnerPitches } from "@/components/admin/PartnerPitches";
import { MAIL_FONT, mailtoHref } from "@/lib/scb-restaurants";
import { BILVERKSTAD_RECIPIENTS } from "@/data/bilverkstad-recipients";

export const Route = createFileRoute("/admin/emails")({
  head: () => ({
    meta: [
      { title: "Mailaktivitet – Admin – Byggliggaren" },
      { name: "robots", content: "noindex" },
      { name: "description", content: "Hantera mejl och förhandsgranska utskick i Byggliggaren." },
      { property: "og:title", content: "Mailaktivitet – Admin – Byggliggaren" },
      { property: "og:description", content: "Hantera mejl och förhandsgranska utskick i Byggliggaren." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData({
      queryKey: ["admin", "email-activity"],
      queryFn: () => adminListEmailActivity(),
    });
  },
  errorComponent: ({ error }) => (
    <div className="text-sm text-destructive">Kunde inte ladda: {(error as Error).message}</div>
  ),
  component: EmailActivityPage,
});

function formatDateTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString("sv-SE", { dateStyle: "short", timeStyle: "short" });
}

function statusBadge(status: string) {
  const map: Record<string, string> = {
    sent: "bg-green-500/15 text-green-600",
    opened: "bg-emerald-500/20 text-emerald-700",
    pending: "bg-yellow-500/15 text-yellow-700",
    failed: "bg-red-500/15 text-red-600",
    dlq: "bg-red-500/15 text-red-600",
    suppressed: "bg-muted text-muted-foreground",
    bounced: "bg-red-500/15 text-red-600",
    complained: "bg-red-500/15 text-red-600",
    planned: "bg-blue-500/15 text-blue-600",
    already_active: "bg-muted text-muted-foreground",
    already_sent: "bg-muted text-muted-foreground",
  };
  const label = status === "opened" ? "öppnat" : status;
  return <Badge className={map[status] ?? "bg-muted"}>{label}</Badge>;
}

function ScheduledQueueCard() {
  const { data } = useQuery({
    queryKey: ["admin", "scheduled-email-queue"],
    queryFn: () => adminScheduledEmailQueue(),
  });
  const days = data?.days ?? [];
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Clock className="h-4 w-4" /> Schemalagda mail per dag
        </CardTitle>
        <CardDescription>
          Mail som ligger i kön och skickas automatiskt framöver – totalt {data?.total ?? 0} st.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {days.length === 0 ? (
          <p className="text-sm text-muted-foreground">Inga schemalagda mail i kön just nu.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3">Datum</th>
                  <th className="py-2 pr-3">Schemalagda</th>
                </tr>
              </thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.date} className="border-t border-border">
                    <td className="py-2 pr-3 whitespace-nowrap">{d.date}</td>
                    <td className="py-2 pr-3 font-medium">{d.queued}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function EmailActivityPage() {
  const { data } = useSuspenseQuery({
    queryKey: ["admin", "email-activity"],
    queryFn: () => adminListEmailActivity(),
  });

  const outreach = data.logs.filter((l) => l.template_name === "outreach-satisfaction");
  const fordonsservice = data.logs.filter((l) => l.template_name === "fordonsservice-outreach");
  const bilverkstad = data.logs.filter((l) => l.template_name === "bilverkstad-outreach");
  const bilverkstadReminder = data.logs.filter((l) => l.template_name === "bilverkstad-reminder");
  const activation = data.logs.filter((l) => l.template_name === "activation-reminder");
  const renewal = data.logs.filter((l) => l.template_name === "renewal-reminder");
  const outreachNames = new Set([
    "outreach-satisfaction",
    "fordonsservice-outreach",
    "bilverkstad-outreach",
    "bilverkstad-reminder",
    "activation-reminder",
    "renewal-reminder",
  ]);
  const other = data.logs.filter((l) => !outreachNames.has(l.template_name ?? ""));

  return (
    <div className="space-y-6">
      <Link
        to="/admin"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Tillbaka
      </Link>

      <div>
        <h1 className="text-2xl font-semibold">Mailaktivitet</h1>
        <p className="text-sm text-muted-foreground">Skickade och planerade automatiska mail.</p>
      </div>

      <OutreachSender />

      <MediaPitches />

      <PartnerPitches />

      <BilverkstadBulkSender />
      <BilverkstadBulkSender variant="reminder" />

      <LeadFinder />

      <RecommendationsCard />


      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Mail className="h-4 w-4" /> Totalt skickade mail per dag
          </CardTitle>
          <CardDescription>Alla mail från siten, oavsett skäl – senaste 7 dagarna.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3">Datum</th>
                  <th className="py-2 pr-3">Totalt</th>
                  <th className="py-2 pr-3">Levererade</th>
                  <th className="py-2 pr-3">Misslyckade</th>
                </tr>
              </thead>
              <tbody>
                {data.daily.map((d) => (
                  <tr key={d.date} className="border-t border-border">
                    <td className="py-2 pr-3 whitespace-nowrap">{d.date}</td>
                    <td className="py-2 pr-3 font-medium">{d.total}</td>
                    <td className="py-2 pr-3 text-green-600">{d.sent}</td>
                    <td className="py-2 pr-3 text-destructive">{d.failed}</td>
                  </tr>
                ))}
                <tr className="border-t-2 border-border font-semibold">
                  <td className="py-2 pr-3">Summa 7 dagar</td>
                  <td className="py-2 pr-3">{data.daily.reduce((s, d) => s + d.total, 0)}</td>
                  <td className="py-2 pr-3">{data.daily.reduce((s, d) => s + d.sent, 0)}</td>
                  <td className="py-2 pr-3">{data.daily.reduce((s, d) => s + d.failed, 0)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <ScheduledQueueCard />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="h-4 w-4" /> Planerade aktiveringspåminnelser
          </CardTitle>
          <CardDescription>
            Användare som registrerat sig senaste 48h. Skickas ~24h efter registrering (cron 08:00).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.planned.length === 0 ? (
            <p className="text-sm text-muted-foreground">Inga användare i fönstret.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-3">E-post</th>
                    <th className="py-2 pr-3">Registrerad</th>
                    <th className="py-2 pr-3">Planerad utskick</th>
                    <th className="py-2 pr-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.planned.map((p) => (
                    <tr key={p.user_id} className="border-t border-border">
                      <td className="py-2 pr-3">{p.email}</td>
                      <td className="py-2 pr-3">{formatDateTime(p.created_at)}</td>
                      <td className="py-2 pr-3">{formatDateTime(p.scheduled_for)}</td>
                      <td className="py-2 pr-3">{statusBadge(p.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <EmailLogTable title="Utskick – Nöjda med er personalliggare?" rows={outreach} />
      <EmailLogTable title="Utskick – Personalliggare fordonsservice" rows={fordonsservice} />
      <EmailLogTable title="Utskick – Bilverkstäder (Autoexperten)" rows={bilverkstad} />
      <EmailLogTable title="Påminnelse – Bilverkstäder (Autoexperten)" rows={bilverkstadReminder} />
      <EmailLogTable title="Aktiveringspåminnelser" rows={activation} />
      <EmailLogTable title="Förnyelsepåminnelser" rows={renewal} />
      <EmailLogTable title="Övriga mail" rows={other} />
    </div>
  );
}

const PIZZERIA_SUBJECT = "Är er personalliggare redo för en oanmäld kontroll?";
const PIZZERIA_BODY = `Hej,

Skatteverket kräver att även pizzerior har en personalliggare över vem som arbetar och när. Vid en oanmäld kontroll ska liggaren stämma med vilka som finns i lokalen.

Med Byggliggaren checkar ni in och ut med mobilen via en QR-kod vid ingången, och liggaren kan även vara öppen på en gemensam dator vid kassan så att alla enkelt stämplar där.

Priset är 299 kr exkl. moms per månad, utan bindningstid.
Testa gratis i 14 dagar med koden GRATIS14 – kortuppgifter krävs, men inget dras om ni avbryter inom 14 dagar. Erbjudandet gäller upp till 100 inlösen, så länge platser finns kvar:
https://byggliggaren.com/personalliggare-for/restaurang/pizzeria?utm_source=email&utm_medium=outreach&utm_campaign=pizzeria

Liggaren arkiveras i två år och kan exporteras vid kontroll.

Har ni frågor? Svara på det här mejlet så hör jag av mig.

${outreachMediaLines("byggliggaren").join("\n")}
Vänliga hälsningar
Nicholas – Byggliggaren
byggliggaren.com

Detta mejl skickas till er i marknadsföringssyfte. Vill du inte ha fler mejl, svara med "Avregistrera".`;

const ALLMANNYTTA_SUBJECT =
  "Elektronisk personalliggare för era byggprojekt, igång på en minut";
const ALLMANNYTTA_BODY = `Hej [förnamn],

Som byggherre ansvarar ni för att det finns en elektronisk personalliggare på era byggarbetsplatser, oavsett om det gäller nyproduktion eller större underhållsprojekt.

Flera allmännyttiga bostadsbolag använder redan Byggliggaren för att slippa krångel med detta. Det som uppskattas mest:

- Personalen checkar in och ut med mobilen via en QR-kod på plats. Ingen extra utrustning behövs.
- Liggaren uppfyller Skatteverkets krav och kan visas direkt vid en oanmäld kontroll.
- Du får en avidentifierad sammanställning (antal personer per dag och timme) som PDF, till exempel inför dialog med Byggnads.
- Projekt kan läggas upp i förväg och aktiveras när det är dags. Ni betalar bara för den tid projektet är aktivt.

Priset är 299 kr per månad och projekt exkl. moms, utan bindningstid. Det tar ungefär en minut att komma igång: https://byggliggaren.com/fastighetsbolag?utm_source=email&utm_medium=outreach&utm_campaign=allmannyttan

Vill ni veta mer? Svara gärna på det här mejlet med en tid som passar för ett kort samtal på 15 minuter, så ringer jag upp.

${outreachMediaLines("byggliggaren").join("\n")}
Vänliga hälsningar
Nicholas
Byggliggaren – byggliggaren.com

Vill du inte få fler mejl från oss? Svara med "Avregistrera".`;

const MANUAL_TEMPLATES: Record<string, { subject: string; body: string }> = {
  "pizzeria-manual": { subject: PIZZERIA_SUBJECT, body: PIZZERIA_BODY },
  "allmannyttan-manual": { subject: ALLMANNYTTA_SUBJECT, body: ALLMANNYTTA_BODY },
};

const MANUAL_EMAIL_STYLE =
  "margin:0;padding:32px 16px;background-color:#f4f5f7;font-family:Arial,Helvetica,sans-serif;" +
  "color:#222222;font-size:15px;line-height:1.55;font-weight:normal;";
const MANUAL_EMAIL_INNER_STYLE =
  "max-width:600px;margin:0 auto;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:8px;padding:28px 32px;";

/** Converts a plain-text outreach body into a tidy HTML email (Arial, no bold). */
function renderManualEmailHtml(body: string): string {
  const linkUrl = "https://byggliggaren.com/fastighetsbolag?utm_source=email&utm_medium=outreach&utm_campaign=allmannyttan";
  const paragraphs: string[] = [];
  const listItems: string[] = [];
  let inList = false;

  const flushList = () => {
    if (!inList) return;
    paragraphs.push(
      `<ul style="${MAIL_FONT};margin:0 0 16px;padding-left:20px;">` +
        listItems
          .map((item) => `<li style="${MAIL_FONT};margin-bottom:6px;">${escapeHtml(item)}</li>`)
          .join("") +
        `</ul>`,
    );
    listItems.length = 0;
    inList = false;
  };

  for (const rawLine of body.split("\n")) {
    const line = rawLine.trim();
    if (line.startsWith("- ")) {
      inList = true;
      listItems.push(line.slice(2));
      continue;
    }
    flushList();
    if (line === "") continue;
    let text = escapeHtml(line);
    text = text.replace(
      /https:\/\/byggliggaren\.com\/\?[^ \t]+/g,
      `<a href="${linkUrl}" style="color:#1d4ed8;text-decoration:underline;">byggliggaren.com</a>`,
    );
    const mediaLabel = outreachMediaLinkLabel(line);
    if (mediaLabel) text = `<a href="${escapeHtml(line)}" style="color:#1d4ed8;text-decoration:underline;">${escapeHtml(mediaLabel)}</a>`;
    paragraphs.push(
      `<p style="${MAIL_FONT};margin:0 0 16px;">${text}</p>`,
    );
  }
  flushList();

  return `<!DOCTYPE html><html><body style="${MANUAL_EMAIL_STYLE}"><div style="${MANUAL_EMAIL_INNER_STYLE}${MAIL_FONT}">${paragraphs.join("")}</div></body></html>`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Copies an HTML-formatted email to the clipboard (falls back to plain text). */
async function copyFormattedEmail(text: string, html: string): Promise<"html" | "text" | null> {
  try {
    if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/html": new Blob([html], { type: "text/html" }),
          "text/plain": new Blob([text], { type: "text/plain" }),
        }),
      ]);
      return "html";
    }
  } catch {
    // Fall through to plain-text copy.
  }
  try {
    await navigator.clipboard.writeText(text);
    return "text";
  } catch {
    return null;
  }
}

const OUTREACH_TEMPLATES = [
  {
    name: "allmannyttan-manual",
    label: "Allmännyttiga bostadsbolag",
    description:
      "Kopiera mejlet och klistra in i din e-postapp så behålls formateringen; ”Öppna i e-postapp” fyller i ren text i stället. En mottagare i taget.",
  },
  {
    name: "pizzeria-manual",
    label: "Pizzerior – personalliggare",
    description:
      "Kopiera mejlet och klistra in i din e-postapp så behålls formateringen; ”Öppna i e-postapp” fyller i ren text i stället. En mottagare i taget.",
  },
  {
    name: "outreach-satisfaction",
    label: "Nöjda med er personalliggare?",
    description:
      "”Nöjda med er personalliggare?” – skickas från info@byggliggaren.com med länk till hemsidan. Öppning loggas nedan och besök syns i besöksstatistiken. En mottagare i taget.",
  },
  {
    name: "fordonsservice-outreach",
    label: "Personalliggare fordonsservice",
    description:
      "Information om krav på personalliggare för fordonsservice och hur Byggliggaren hjälper. Skickas från info@byggliggaren.com med länk till fordonsservice-sidan. En mottagare i taget.",
  },
  {
    name: "redovisningsbyra-outreach",
    label: "Redovisningsbyrå – behov hos era kunder?",
    description:
      "Personligt utskick till redovisningsbyråer om Byggliggaren som ett enklare alternativ för deras kunder. Skickas från info@byggliggaren.com. En mottagare i taget.",
  },
  {
    name: "bilverkstad-outreach",
    label: "Bilverkstäder (Autoexperten)",
    description:
      "Utskick till bilverkstäder med hint om Autoexperten-verkstäder som redan använder tjänsten och koden TESTA20. Skickas från info@byggliggaren.com.",
  },
] as const;

const CAMPAIGN_DAYS = 10;
const SEND_WINDOW_START_HOUR = 9;
const SEND_WINDOW_END_HOUR = 16;

/** Next 10 weekdays (Mon–Fri), starting today if it is a weekday. */
function nextWeekdays(count: number): Date[] {
  const days: Date[] = [];
  const d = new Date();
  while (days.length < count) {
    const dow = d.getDay();
    if (dow !== 0 && dow !== 6) days.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return days;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** Seconds from now until `date` at `hour`:`minute` local time. */
function delayUntil(date: Date, hour: number, minute: number): number {
  const at = new Date(date);
  at.setHours(hour, minute, 0, 0);
  return Math.max(0, Math.floor((at.getTime() - Date.now()) / 1000));
}

function BilverkstadBulkSender({ variant = "outreach" }: { variant?: "outreach" | "reminder" }) {
  const isReminder = variant === "reminder";
  const templateName = isReminder ? "bilverkstad-reminder" : "bilverkstad-outreach";
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(0);
  const total = BILVERKSTAD_RECIPIENTS.length;
  const days = nextWeekdays(CAMPAIGN_DAYS);
  const perDay = Math.ceil(total / days.length);
  const windowMinutes = (SEND_WINDOW_END_HOUR - SEND_WINDOW_START_HOUR) * 60;
  const lastDay = days[days.length - 1];
  const lastDayLabel = lastDay.toLocaleDateString("sv-SE", {
    day: "numeric",
    month: "long",
  });

  async function sendAll() {
    if (running) return;
    const phrase = window.prompt(
      `Schemalägg ${total} mejl över ${days.length} vardagar (ca ${perDay}/dag, 09–16, sista dagen ${lastDayLabel})? Skriv SKICKA för att bekräfta.`,
    );
    if (phrase !== "SKICKA") return;
    setRunning(true);
    setDone(0);
    for (let i = 0; i < total; i++) {
      const r = BILVERKSTAD_RECIPIENTS[i];
      const dayIndex = Math.floor(i / perDay);
      const slot = i % perDay;
      const countToday = Math.min(perDay, total - dayIndex * perDay);
      const minuteOffset =
        countToday > 1 ? Math.round((slot / (countToday - 1)) * windowMinutes) : 0;
      let startMinutes = SEND_WINDOW_START_HOUR * 60;
      if (isSameDay(days[dayIndex], new Date())) {
        // Today: start a few minutes from now instead of at 09:00.
        const now = new Date();
        startMinutes = Math.max(startMinutes, now.getHours() * 60 + now.getMinutes() + 5);
      }
      const totalMinutes = Math.min(startMinutes + minuteOffset, SEND_WINDOW_END_HOUR * 60 - 1);
      const hour = Math.floor(totalMinutes / 60);
      const minute = totalMinutes % 60;
      await sendTransactionalEmail({
        templateName,
        recipientEmail: r.email,
        idempotencyKey: `${templateName}-${r.email}`,
        delaySeconds: delayUntil(days[dayIndex], hour, minute),
      });
      setDone(i + 1);
      await new Promise((res) => setTimeout(res, 150));
    }
    setRunning(false);
    toast.success(`${total} mejl schemalagda över ${days.length} vardagar`);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Send className="h-4 w-4" />{" "}
          {isReminder ? "Påminnelse till Autoexperten-verkstäder" : "Utskick till Autoexperten-verkstäder"}
        </CardTitle>
        <CardDescription>
          {isReminder && "Återkopplar till det tidigare mejlet och frågar om det är intressant. "}
          {total} verkstäder (exkl. Västerås) från autoexperten.se. Mejlen schemaläggs jämnt över
          de kommande {days.length} vardagarna (ca {perDay} per dag, 09–16, sista utskick{" "}
          {lastDayLabel}). Varje adress får mailet högst en gång. Avregistrerade adresser hoppas
          över automatiskt.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <details>
          <summary className="cursor-pointer text-sm text-muted-foreground">Visa mottagare</summary>
          <div className="mt-2 max-h-64 overflow-auto text-xs">
            {BILVERKSTAD_RECIPIENTS.map((r) => (
              <div key={r.email} className="border-t border-border py-1">
                {r.title} · {r.city} · {r.email}
              </div>
            ))}
          </div>
        </details>
        <Button onClick={sendAll} disabled={running}>
          {running ? `Schemalägger… ${done}/${total}` : `Schemalägg alla ${total} över 10 vardagar`}
        </Button>
      </CardContent>
    </Card>
  );
}

function OutreachSender() {
  const [email, setEmail] = useState("");
  const [templateName, setTemplateName] = useState<string>("outreach-satisfaction");
  const [sending, setSending] = useState(false);
  const [showPreview, setShowPreview] = useState(true);

  const preview = useQuery({
    queryKey: ["admin", "email-template-preview", templateName],
    queryFn: () => adminRenderEmailTemplate({ data: { name: templateName } }),
    enabled: showPreview && !MANUAL_TEMPLATES[templateName],
  });

  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  const activeTemplate =
    OUTREACH_TEMPLATES.find((t) => t.name === templateName) ?? OUTREACH_TEMPLATES[0];

  async function handleCopy() {
    const manual = MANUAL_TEMPLATES[templateName];
    if (!manual) return;
    const result = await copyFormattedEmail(manual.body, renderManualEmailHtml(manual.body));
    if (result === "html") {
      toast.success("Mejlet kopierat – klistra in i din e-postapp för den formaterade versionen");
    } else if (result === "text") {
      toast.success("Mejlet kopierat som ren text");
    } else {
      toast.error("Kunde inte kopiera mejlet");
    }
  }

  async function handleSend() {
    if (!valid || sending) return;
    const manual = MANUAL_TEMPLATES[templateName];
    if (manual) {
      const recipient = email.trim().toLowerCase();
      // CRLF-radbrytningar, annars slår Outlook ihop styckena.
      window.location.href = mailtoHref(recipient, manual);
      setEmail("");
      return;
    }
    setSending(true);
    try {
      const recipient = email.trim().toLowerCase();
      await sendTransactionalEmail({
        templateName,
        recipientEmail: recipient,
        idempotencyKey: `${templateName}-${recipient}-${Date.now()}`,
      });
      toast.success(`Mail skickat till ${recipient}`);
      setEmail("");
    } catch {
      toast.error("Kunde inte skicka mailet");
    } finally {
      setSending(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Send className="h-4 w-4" /> Skicka utskick
        </CardTitle>
        <CardDescription>{activeTemplate.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-2">
          <select
            value={templateName}
            onChange={(e) => setTemplateName(e.target.value)}
            className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:ring-1 focus:ring-ring"
          >
            {OUTREACH_TEMPLATES.map((t) => (
              <option key={t.name} value={t.name}>
                {t.label}
              </option>
            ))}
          </select>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              type="email"
              inputMode="email"
              autoComplete="off"
              placeholder="namn@foretag.se"
              value={email}
              maxLength={255}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSend();
              }}
            />
            <Button onClick={handleSend} disabled={!valid || sending} className="shrink-0">
              {sending ? "Skickar…" : MANUAL_TEMPLATES[templateName] ? "Öppna i e-postapp" : "Skicka mail"}
            </Button>
            {MANUAL_TEMPLATES[templateName] && (
              <Button
                type="button"
                variant="outline"
                onClick={handleCopy}
                className="shrink-0"
              >
                Kopiera mejlet
              </Button>
            )}
          </div>
          <div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowPreview((v) => !v)}
            >
              {showPreview ? "Dölj förhandsgranskning" : "Visa förhandsgranskning"}
            </Button>
          </div>
          {showPreview && (
            <div className="rounded-md border border-border overflow-hidden">
              {MANUAL_TEMPLATES[templateName] ? (
                <div className="max-h-[520px] overflow-auto bg-white">
                  <p className="border-b border-border px-4 py-2 text-sm text-muted-foreground">
                    Ämne: {MANUAL_TEMPLATES[templateName].subject}
                  </p>
                  <div
                    dangerouslySetInnerHTML={{
                      __html: renderManualEmailHtml(MANUAL_TEMPLATES[templateName].body),
                    }}
                  />
                </div>
              ) : preview.isPending ? (
                <div className="p-4 text-sm text-muted-foreground">Laddar förhandsgranskning…</div>
              ) : preview.error ? (
                <div className="p-4 text-sm text-destructive">
                  Kunde inte förhandsgranska mallen.
                </div>
              ) : (
                <div
                  className="max-h-[520px] overflow-auto bg-white"
                  dangerouslySetInnerHTML={{ __html: preview.data?.html ?? "" }}
                />
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

type LogRow = {
  id: string;
  message_id: string | null;
  template_name: string | null;
  recipient_email: string | null;
  status: string | null;
  error_message: string | null;
  created_at: string;
  opened?: boolean;
  opened_at?: string | null;
  clicked?: boolean;
  clicked_at?: string | null;
  bounced?: boolean;
  bounce_reason?: string | null;
  failed?: boolean;
  unsubscribed?: boolean;
};

function Flag({ on, yes, no, at }: { on: boolean; yes: string; no: string; at?: string | null }) {
  if (!on) return <span className="text-xs text-muted-foreground">{no}</span>;
  return (
    <span className="text-xs font-medium text-green-600">
      {yes}
      {at && <span className="block font-normal text-muted-foreground">{formatDateTime(at)}</span>}
    </span>
  );
}

function EmailLogTable({ title, rows }: { title: string; rows: Array<LogRow> }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Mail className="h-4 w-4" /> {title}{" "}
          <span className="text-xs font-normal text-muted-foreground">({rows.length})</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">Inga poster.</p>
        ) : (
          (() => {
                const openedCount = rows.filter((r) => r.opened).length;
                const clickedCount = rows.filter((r) => r.clicked).length;
                const bouncedCount = rows.filter((r) => r.bounced).length;
                const unsubCount = rows.filter((r) => r.unsubscribed).length;
                return (
                  <>
                    <div className="mb-2 text-xs text-muted-foreground">
                      {rows.length} mail · {openedCount} öppnade · {clickedCount} besökte sidan ·{" "}
                      {bouncedCount} bounce · {unsubCount} avregistrerade
                    </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="text-left text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Tid</th>
                        <th className="py-2 pr-3">Mottagare</th>
                        <th className="py-2 pr-3">Mall</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2 pr-3">Bounce</th>
                        <th className="py-2 pr-3">Öppnat</th>
                        <th className="py-2 pr-3">Besök</th>
                        <th className="py-2 pr-3">Avreg.</th>
                        <th className="py-2 pr-3">Fel</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.slice(0, 100).map((r) => (
                        <tr key={r.id} className="border-t border-border align-top">
                          <td className="py-2 pr-3 whitespace-nowrap">
                            {formatDateTime(r.created_at)}
                          </td>
                          <td className="py-2 pr-3 break-all">{r.recipient_email}</td>
                          <td className="py-2 pr-3 text-muted-foreground">{r.template_name}</td>
                          <td className="py-2 pr-3">{statusBadge(r.status ?? "")}</td>
                          <td className="py-2 pr-3 whitespace-nowrap">
                            {r.bounced ? (
                              <span className="text-xs font-medium text-destructive">
                                Ja
                                {r.bounce_reason && (
                                  <span className="block font-normal text-muted-foreground">
                                    {r.bounce_reason}
                                  </span>
                                )}
                              </span>
                            ) : (
                              <span className="text-xs text-muted-foreground">Nej</span>
                            )}
                          </td>
                          <td className="py-2 pr-3 whitespace-nowrap">
                            <Flag on={!!r.opened} yes="Ja" no="Nej" at={r.opened_at} />
                          </td>
                          <td className="py-2 pr-3 whitespace-nowrap">
                            <Flag on={!!r.clicked} yes="Ja" no="Nej" at={r.clicked_at} />
                          </td>
                          <td className="py-2 pr-3 whitespace-nowrap">
                            {r.unsubscribed ? (
                              <span className="text-xs font-medium text-destructive">Ja</span>
                            ) : (
                              <span className="text-xs text-muted-foreground">Nej</span>
                            )}
                          </td>
                          <td className="py-2 pr-3 text-xs text-destructive">{r.error_message}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            );
          })()
        )}
      </CardContent>
    </Card>
  );
}

function RecommendationsCard() {
  const { data } = useQuery({
    queryKey: ["admin", "recommendations"],
    queryFn: () => adminListRecommendations(),
  });
  const rows = data?.rows ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Share2 className="h-4 w-4" /> Rekommendationer från kunder
        </CardTitle>
        <CardDescription>
          Kunder med aktiverat projekt kan rekommendera Byggliggaren. Här ser du vem som skickat,
          till vilken e-post och om mottagaren besökt hemsidan via länken.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">Inga rekommendationer skickade ännu.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3">Skickat</th>
                  <th className="py-2 pr-3">Från</th>
                  <th className="py-2 pr-3">Till</th>
                  <th className="py-2 pr-3">Besök</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-border align-top">
                    <td className="py-2 pr-3 whitespace-nowrap">{formatDateTime(r.created_at)}</td>
                    <td className="py-2 pr-3">
                      <div className="font-medium">{r.sender_name || "—"}</div>
                      <div className="text-xs text-muted-foreground break-all">{r.sender_email}</div>
                    </td>
                    <td className="py-2 pr-3 break-all">{r.recipient_email}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">
                      {r.visit_count > 0 ? (
                        <span className="text-green-600">
                          Ja ({r.visit_count})
                          {r.first_visit_at && (
                            <span className="block text-xs text-muted-foreground">
                              {formatDateTime(r.first_visit_at)}
                            </span>
                          )}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Nej</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
