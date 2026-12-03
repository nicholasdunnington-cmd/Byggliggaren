/** Browser-safe: regler och texter för påminnelsen om utcheckning (per projekt, på som standard). */
import type { Lang } from "./checkin-i18n";

/** Kvartstider, eftersom kontrollen körs var femtonde minut. */
export const REMINDER_TIME_OPTIONS: string[] = Array.from({ length: 96 }, (_, i) =>
  `${String(Math.floor(i / 4)).padStart(2, "0")}:${String((i % 4) * 15).padStart(2, "0")}`);
const TIME_RE = /^([01]\d|2[0-3]):(00|15|30|45)$/;
export const isReminderTime = (v: unknown): v is string => typeof v === "string" && TIME_RE.test(v);

/** Byggen slutar på eftermiddagen, restauranger sent på kvällen. */
export const defaultReminderTime = (siteBrand: string | null | undefined) => (siteBrand === "byggliggaren" || !siteBrand ? "17:00" : "23:00");
export const reminderTimeFor = (p: { checkout_reminder_time?: string | null; site_brand?: string | null }) =>
  isReminderTime(p.checkout_reminder_time) ? p.checkout_reminder_time : defaultReminderTime(p.site_brand);

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
/** Så länge efter vald tid får påminnelsen gå ut, ifall en körning uteblir. */
export const REMINDER_WINDOW_MINUTES = 45;
/** Den som nyss checkat in ska inte få en påminnelse direkt. */
export const REMINDER_MIN_CHECKED_IN_MS = 2 * 3600_000;
/** Äldre incheckningar hanteras av den befintliga varningen för långa pass. */
export const REMINDER_MAX_CHECKED_IN_MS = 16 * 3600_000;

/** Är det dags för projektets påminnelse? `nowMinutes` är minuter efter midnatt svensk tid. */
export function reminderDue(timeLocal: string, nowMinutes: number) {
  const start = minutes(timeLocal);
  const diff = (nowMinutes - start + 1440) % 1440;
  return diff < REMINDER_WINDOW_MINUTES;
}

export type CheckInRow = { id: string; employee_id: string; type: string; ts: string };
/** Senaste stämplingen per person avgör: bara den som fortfarande står som incheckad påminns. */
export function stillCheckedIn(rows: CheckInRow[], now: Date): CheckInRow[] {
  const latest = new Map<string, CheckInRow>();
  for (const r of [...rows].sort((a, b) => b.ts.localeCompare(a.ts))) if (!latest.has(r.employee_id)) latest.set(r.employee_id, r);
  return [...latest.values()].filter((r) => {
    const age = now.getTime() - new Date(r.ts).getTime();
    return r.type === "in" && age >= REMINDER_MIN_CHECKED_IN_MS && age <= REMINDER_MAX_CHECKED_IN_MS;
  });
}

export type ReminderText = { offer: string; on: string; off: string; blocked: string; title: string; body: string };
/** {time} = klockslag, {project} = projektets namn. */
export const REMINDER_TEXT: Record<Lang, ReminderText> = {
  sv: { offer: "Påminn mig om jag glömmer checka ut", on: "Påminnelse kl. {time} om du är kvar incheckad", off: "Stäng av", blocked: "Notiser är avstängda för sidan i telefonens inställningar.", title: "Glömt checka ut?", body: "Du är fortfarande incheckad på {project}. Tryck här för att checka ut." },
  no: { offer: "Minn meg på det hvis jeg glemmer å sjekke ut", on: "Påminnelse kl. {time} hvis du fortsatt er sjekket inn", off: "Slå av", blocked: "Varsler er slått av for siden i telefonens innstillinger.", title: "Glemt å sjekke ut?", body: "Du er fortsatt sjekket inn på {project}. Trykk her for å sjekke ut." },
  da: { offer: "Mind mig om det, hvis jeg glemmer at tjekke ud", on: "Påmindelse kl. {time}, hvis du stadig er tjekket ind", off: "Slå fra", blocked: "Notifikationer er slået fra for siden i telefonens indstillinger.", title: "Glemt at tjekke ud?", body: "Du er stadig tjekket ind på {project}. Tryk her for at tjekke ud." },
  en: { offer: "Remind me if I forget to check out", on: "Reminder at {time} if you are still checked in", off: "Turn off", blocked: "Notifications are turned off for this site in your phone settings.", title: "Forgot to check out?", body: "You are still checked in at {project}. Tap here to check out." },
  de: { offer: "Erinnere mich, wenn ich das Auschecken vergesse", on: "Erinnerung um {time}, wenn du noch eingecheckt bist", off: "Ausschalten", blocked: "Benachrichtigungen sind für diese Seite in den Telefoneinstellungen deaktiviert.", title: "Auschecken vergessen?", body: "Du bist noch bei {project} eingecheckt. Tippe hier, um auszuchecken." },
  fr: { offer: "Me rappeler si j'oublie de pointer la sortie", on: "Rappel à {time} si tu es encore pointé", off: "Désactiver", blocked: "Les notifications sont désactivées pour ce site dans les réglages du téléphone.", title: "Sortie oubliée ?", body: "Tu es encore pointé sur {project}. Appuie ici pour pointer la sortie." },
  es: { offer: "Recuérdame si olvido registrar la salida", on: "Recordatorio a las {time} si sigues registrado", off: "Desactivar", blocked: "Las notificaciones están desactivadas para este sitio en los ajustes del teléfono.", title: "¿Olvidaste registrar la salida?", body: "Sigues registrado en {project}. Toca aquí para registrar la salida." },
  pt: { offer: "Lembra-me se eu esquecer de registar a saída", on: "Lembrete às {time} se ainda estiveres registado", off: "Desativar", blocked: "As notificações estão desativadas para este site nas definições do telemóvel.", title: "Esqueceste a saída?", body: "Ainda estás registado em {project}. Toca aqui para registar a saída." },
  ru: { offer: "Напомнить, если я забуду отметить выход", on: "Напоминание в {time}, если ты ещё отмечен на объекте", off: "Выключить", blocked: "Уведомления для этого сайта отключены в настройках телефона.", title: "Забыл отметить выход?", body: "Ты всё ещё отмечен на объекте {project}. Нажми, чтобы отметить выход." },
  uk: { offer: "Нагадати, якщо я забуду відмітити вихід", on: "Нагадування о {time}, якщо ти ще відмічений на об'єкті", off: "Вимкнути", blocked: "Сповіщення для цього сайту вимкнено в налаштуваннях телефону.", title: "Забув відмітити вихід?", body: "Ти досі відмічений на об'єкті {project}. Натисни, щоб відмітити вихід." },
  be: { offer: "Нагадаць, калі я забуду адзначыць выхад", on: "Напамін у {time}, калі ты яшчэ адзначаны на аб'екце", off: "Выключыць", blocked: "Апавяшчэнні для гэтага сайта выключаны ў наладах тэлефона.", title: "Забыў адзначыць выхад?", body: "Ты ўсё яшчэ адзначаны на аб'екце {project}. Націсні, каб адзначыць выхад." },
  pl: { offer: "Przypomnij mi, jeśli zapomnę się wymeldować", on: "Przypomnienie o {time}, jeśli nadal jesteś zameldowany", off: "Wyłącz", blocked: "Powiadomienia dla tej strony są wyłączone w ustawieniach telefonu.", title: "Zapomniałeś się wymeldować?", body: "Nadal jesteś zameldowany na {project}. Dotknij, aby się wymeldować." },
  hu: { offer: "Emlékeztess, ha elfelejtek kijelentkezni", on: "Emlékeztető {time}-kor, ha még be vagy jelentkezve", off: "Kikapcsolás", blocked: "Az értesítések ki vannak kapcsolva ehhez az oldalhoz a telefon beállításaiban.", title: "Elfelejtettél kijelentkezni?", body: "Még be vagy jelentkezve itt: {project}. Koppints ide a kijelentkezéshez." },
  it: { offer: "Ricordamelo se dimentico di registrare l'uscita", on: "Promemoria alle {time} se risulti ancora presente", off: "Disattiva", blocked: "Le notifiche sono disattivate per questo sito nelle impostazioni del telefono.", title: "Uscita dimenticata?", body: "Risulti ancora presente su {project}. Tocca qui per registrare l'uscita." },
  el: { offer: "Υπενθύμισέ μου αν ξεχάσω να καταγράψω την έξοδο", on: "Υπενθύμιση στις {time} αν είσαι ακόμη καταγεγραμμένος", off: "Απενεργοποίηση", blocked: "Οι ειδοποιήσεις είναι απενεργοποιημένες για τη σελίδα στις ρυθμίσεις του τηλεφώνου.", title: "Ξέχασες την έξοδο;", body: "Είσαι ακόμη καταγεγραμμένος στο {project}. Πάτησε εδώ για έξοδο." },
  et: { offer: "Tuleta meelde, kui unustan välja märkida", on: "Meeldetuletus kell {time}, kui oled veel sisse märgitud", off: "Lülita välja", blocked: "Teavitused on selle lehe jaoks telefoni seadetes välja lülitatud.", title: "Unustasid välja märkida?", body: "Oled endiselt sisse märgitud: {project}. Puuduta siia, et välja märkida." },
  lv: { offer: "Atgādini, ja aizmirstu reģistrēt iziešanu", on: "Atgādinājums plkst. {time}, ja vēl esi reģistrēts objektā", off: "Izslēgt", blocked: "Paziņojumi šai lapai ir izslēgti tālruņa iestatījumos.", title: "Aizmirsi reģistrēt iziešanu?", body: "Tu joprojām esi reģistrēts objektā {project}. Pieskaries, lai reģistrētu iziešanu." },
  lt: { offer: "Priminti, jei pamiršiu užregistruoti išvykimą", on: "Priminimas {time}, jei dar esi užregistruotas", off: "Išjungti", blocked: "Pranešimai šiam puslapiui išjungti telefono nustatymuose.", title: "Pamiršai užregistruoti išvykimą?", body: "Vis dar esi užregistruotas objekte {project}. Paliesk čia, kad užregistruotum išvykimą." },
  hr: { offer: "Podsjeti me ako se zaboravim odjaviti", on: "Podsjetnik u {time} ako si još prijavljen", off: "Isključi", blocked: "Obavijesti za ovu stranicu isključene su u postavkama telefona.", title: "Zaboravio si se odjaviti?", body: "Još si prijavljen na {project}. Dodirni ovdje za odjavu." },
  bs: { offer: "Podsjeti me ako se zaboravim odjaviti", on: "Podsjetnik u {time} ako si još prijavljen", off: "Isključi", blocked: "Obavještenja za ovu stranicu isključena su u postavkama telefona.", title: "Zaboravio si se odjaviti?", body: "Još si prijavljen na {project}. Dodirni ovdje za odjavu." },
  ar: { offer: "ذكّرني إذا نسيت تسجيل الخروج", on: "تذكير الساعة {time} إذا كنت ما زلت مسجّل الدخول", off: "إيقاف", blocked: "الإشعارات متوقفة لهذا الموقع في إعدادات الهاتف.", title: "هل نسيت تسجيل الخروج؟", body: "ما زلت مسجّل الدخول في {project}. اضغط هنا لتسجيل الخروج." },
  tr: { offer: "Çıkış yapmayı unutursam hatırlat", on: "Hâlâ giriş yapmış durumdaysan saat {time} için hatırlatma", off: "Kapat", blocked: "Bu site için bildirimler telefon ayarlarında kapalı.", title: "Çıkış yapmayı mı unuttun?", body: "{project} için hâlâ giriş yapmış görünüyorsun. Çıkış yapmak için dokun." },
};
export const reminderText = (lang: string | null | undefined): ReminderText => REMINDER_TEXT[(lang ?? "sv") as Lang] ?? REMINDER_TEXT.sv;
export const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (m, k: string) => values[k] ?? m);

/** Endast kända notistjänster får anropas, så att en sparad adress aldrig kan peka servern mot något annat. */
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /(^|\.)push\.apple\.com$/, /^updates\.push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/];
export function isPushEndpoint(url: unknown): url is string {
  if (typeof url !== "string" || url.length > 1000) return false;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && PUSH_HOSTS.some((re) => re.test(u.hostname));
  } catch { return false; }
}
