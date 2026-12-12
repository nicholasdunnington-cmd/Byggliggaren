import type { Lang } from "./checkin-i18n";
export type StaffView = "stamp" | "schedule" | "vacant" | "hours";
export function staffViews(sites: { scheduling: boolean }[]): StaffView[] {
  return sites.some(s => s.scheduling) ? ["stamp", "schedule", "vacant", "hours"] : ["stamp", "hours"];
}
// Dashboard labels follow the worker's saved language; no English fallback.
const labels: Record<Lang, readonly [string, string, string, string, string, string, string, string]> = {
  sv: ["Min översikt", "Stämpla", "Nästa pass", "Lediga pass", "Mina timmar", "Till översikten", "Inga kommande pass", "Inga lediga pass"],
  en: ["My overview", "Clock in / out", "Next shift", "Available shifts", "My hours", "Back to overview", "No upcoming shifts", "No available shifts"],
  no: ["Min oversikt", "Stemple", "Neste vakt", "Ledige vakter", "Mine timer", "Til oversikten", "Ingen kommende vakter", "Ingen ledige vakter"],
  da: ["Mit overblik", "Stempl ind / ud", "Næste vagt", "Ledige vagter", "Mine timer", "Til overblikket", "Ingen kommende vagter", "Ingen ledige vagter"],
  de: ["Meine Übersicht", "Stempeln", "Nächste Schicht", "Freie Schichten", "Meine Stunden", "Zur Übersicht", "Keine kommenden Schichten", "Keine freien Schichten"],
  fr: ["Mon aperçu", "Pointer", "Prochain service", "Services libres", "Mes heures", "Retour à l’aperçu", "Aucun service à venir", "Aucun service libre"],
  es: ["Mi resumen", "Fichar", "Próximo turno", "Turnos libres", "Mis horas", "Volver al resumen", "No hay próximos turnos", "No hay turnos libres"],
  pt: ["Meu resumo", "Registar ponto", "Próximo turno", "Turnos livres", "Minhas horas", "Voltar ao resumo", "Sem turnos próximos", "Sem turnos livres"],
  ru: ["Мой обзор", "Отметиться", "Следующая смена", "Свободные смены", "Мои часы", "К обзору", "Нет предстоящих смен", "Нет свободных смен"],
  pl: ["Mój przegląd", "Rejestruj czas", "Następna zmiana", "Wolne zmiany", "Moje godziny", "Do przeglądu", "Brak nadchodzących zmian", "Brak wolnych zmian"],
  hu: ["Áttekintésem", "Be- és kilépés", "Következő műszak", "Szabad műszakok", "Munkaóráim", "Vissza az áttekintéshez", "Nincs közelgő műszak", "Nincs szabad műszak"],
  it: ["Il mio riepilogo", "Timbra", "Prossimo turno", "Turni disponibili", "Le mie ore", "Torna al riepilogo", "Nessun turno in programma", "Nessun turno disponibile"],
  et: ["Minu ülevaade", "Registreeri aeg", "Järgmine vahetus", "Vabad vahetused", "Minu tunnid", "Tagasi ülevaatesse", "Tulevasi vahetusi pole", "Vabu vahetusi pole"],
  lv: ["Mans pārskats", "Reģistrēt laiku", "Nākamā maiņa", "Brīvas maiņas", "Manas stundas", "Atpakaļ uz pārskatu", "Nav gaidāmu maiņu", "Nav brīvu maiņu"],
  lt: ["Mano apžvalga", "Žymėti laiką", "Kita pamaina", "Laisvos pamainos", "Mano valandos", "Grįžti į apžvalgą", "Nėra būsimų pamainų", "Nėra laisvų pamainų"],
  hr: ["Moj pregled", "Evidencija dolaska", "Sljedeća smjena", "Slobodne smjene", "Moji sati", "Natrag na pregled", "Nema nadolazećih smjena", "Nema slobodnih smjena"],
  bs: ["Moj pregled", "Prijava / odjava", "Sljedeća smjena", "Slobodne smjene", "Moji sati", "Nazad na pregled", "Nema predstojećih smjena", "Nema slobodnih smjena"],
  ar: ["نظرتي العامة", "تسجيل الحضور", "الوردية القادمة", "الورديات المتاحة", "ساعات عملي", "العودة إلى النظرة العامة", "لا توجد ورديات قادمة", "لا توجد ورديات متاحة"],
  tr: ["Genel bakışım", "Giriş / çıkış", "Sonraki vardiya", "Boş vardiyalar", "Saatlerim", "Genel bakışa dön", "Yaklaşan vardiya yok", "Boş vardiya yok"],
  uk: ["Мій огляд", "Відмітитися", "Наступна зміна", "Вільні зміни", "Мої години", "До огляду", "Немає майбутніх змін", "Немає вільних змін"],
  el: ["Η σύνοψή μου", "Καταγραφή ώρας", "Επόμενη βάρδια", "Διαθέσιμες βάρδιες", "Οι ώρες μου", "Πίσω στη σύνοψη", "Δεν υπάρχουν επόμενες βάρδιες", "Δεν υπάρχουν διαθέσιμες βάρδιες"],
  be: ["Мой агляд", "Адзначыцца", "Наступная змена", "Вольныя змены", "Мае гадзіны", "Да агляду", "Няма будучых змен", "Няма вольных змен"],
};
export function staffLabels(lang: Lang) { return labels[lang]; }
const details: Record<Lang, readonly [string, string, string, string, string, string]> = {
  sv: ["Avslutade pass", "Inga avslutade pass under månaden.", "Pass som behöver granskas ingår inte ännu. Kontakta din chef om en tid saknas.", "Kunde inte hämta dina uppgifter.", "Försök igen", "denna månad"],
  en: ["Completed shifts", "No completed shifts this month.", "Shifts awaiting review are not included yet. Contact your manager if a time is missing.", "Could not load your details.", "Try again", "this month"],
  no: ["Avsluttede vakter", "Ingen avsluttede vakter denne måneden.", "Vakter som må gjennomgås er ikke inkludert ennå. Kontakt lederen hvis en tid mangler.", "Kunne ikke hente opplysningene dine.", "Prøv igjen", "denne måneden"],
  da: ["Afsluttede vagter", "Ingen afsluttede vagter denne måned.", "Vagter til gennemgang er ikke med endnu. Kontakt din leder, hvis en tid mangler.", "Kunne ikke hente dine oplysninger.", "Prøv igen", "denne måned"],
  de: ["Abgeschlossene Schichten", "Keine abgeschlossenen Schichten in diesem Monat.", "Schichten zur Prüfung sind noch nicht enthalten. Wenden Sie sich bei fehlenden Zeiten an Ihre Leitung.", "Ihre Daten konnten nicht geladen werden.", "Erneut versuchen", "diesen Monat"],
  fr: ["Services terminés", "Aucun service terminé ce mois-ci.", "Les services à vérifier ne sont pas encore inclus. Contactez votre responsable si une heure manque.", "Impossible de charger vos données.", "Réessayer", "ce mois-ci"],
  es: ["Turnos terminados", "No hay turnos terminados este mes.", "Los turnos pendientes de revisión aún no se incluyen. Contacta con tu responsable si falta una hora.", "No se pudieron cargar tus datos.", "Reintentar", "este mes"],
  pt: ["Turnos concluídos", "Sem turnos concluídos este mês.", "Os turnos por rever ainda não estão incluídos. Contacte o responsável se faltar uma hora.", "Não foi possível carregar os seus dados.", "Tentar novamente", "este mês"],
  ru: ["Завершённые смены", "Нет завершённых смен в этом месяце.", "Смены на проверке пока не включены. Если время отсутствует, обратитесь к руководителю.", "Не удалось загрузить ваши данные.", "Повторить", "в этом месяце"],
  pl: ["Zakończone zmiany", "Brak zakończonych zmian w tym miesiącu.", "Zmiany do sprawdzenia nie są jeszcze uwzględnione. Jeśli brakuje czasu, skontaktuj się z przełożonym.", "Nie udało się pobrać danych.", "Spróbuj ponownie", "w tym miesiącu"],
  hu: ["Befejezett műszakok", "Nincs befejezett műszak ebben a hónapban.", "Az ellenőrzésre váró műszakok még nem szerepelnek. Hiányzó idő esetén forduljon a vezetőjéhez.", "Az adatokat nem sikerült betölteni.", "Újrapróbálás", "ebben a hónapban"],
  it: ["Turni completati", "Nessun turno completato questo mese.", "I turni da verificare non sono ancora inclusi. Contatta il responsabile se manca un orario.", "Impossibile caricare i tuoi dati.", "Riprova", "questo mese"],
  et: ["Lõpetatud vahetused", "Sel kuul pole lõpetatud vahetusi.", "Kontrolli ootavad vahetused ei ole veel kaasatud. Puuduva aja korral võtke ühendust juhiga.", "Teie andmeid ei saanud laadida.", "Proovi uuesti", "sel kuul"],
  lv: ["Pabeigtās maiņas", "Šomēnes nav pabeigtu maiņu.", "Pārbaudāmās maiņas vēl nav iekļautas. Ja trūkst laika, sazinieties ar vadītāju.", "Neizdevās ielādēt jūsu datus.", "Mēģināt vēlreiz", "šomēnes"],
  lt: ["Baigtos pamainos", "Šį mėnesį nėra baigtų pamainų.", "Tikrinamos pamainos dar neįtrauktos. Jei trūksta laiko, kreipkitės į vadovą.", "Nepavyko įkelti jūsų duomenų.", "Bandyti dar kartą", "šį mėnesį"],
  hr: ["Završene smjene", "Nema završenih smjena ovog mjeseca.", "Smjene za provjeru još nisu uključene. Obratite se voditelju ako vrijeme nedostaje.", "Nije moguće učitati vaše podatke.", "Pokušajte ponovno", "ovog mjeseca"],
  bs: ["Završene smjene", "Nema završenih smjena ovog mjeseca.", "Smjene za pregled još nisu uključene. Obratite se voditelju ako vrijeme nedostaje.", "Nije moguće učitati vaše podatke.", "Pokušajte ponovo", "ovog mjeseca"],
  ar: ["الورديات المكتملة", "لا توجد ورديات مكتملة هذا الشهر.", "الورديات التي تحتاج إلى مراجعة غير مشمولة بعد. تواصل مع مديرك إذا كان هناك وقت مفقود.", "تعذر تحميل بياناتك.", "حاول مجدداً", "هذا الشهر"],
  tr: ["Tamamlanan vardiyalar", "Bu ay tamamlanan vardiya yok.", "İncelenmesi gereken vardiyalar henüz dahil değil. Bir saat eksikse yöneticinizle iletişime geçin.", "Bilgileriniz yüklenemedi.", "Tekrar dene", "bu ay"],
  uk: ["Завершені зміни", "Цього місяця немає завершених змін.", "Зміни на перевірці ще не включені. Якщо бракує часу, зверніться до керівника.", "Не вдалося завантажити ваші дані.", "Спробувати ще раз", "цього місяця"],
  el: ["Ολοκληρωμένες βάρδιες", "Δεν υπάρχουν ολοκληρωμένες βάρδιες αυτόν τον μήνα.", "Οι βάρδιες προς έλεγχο δεν περιλαμβάνονται ακόμη. Επικοινωνήστε με τον υπεύθυνο αν λείπει ώρα.", "Δεν ήταν δυνατή η φόρτωση των στοιχείων σας.", "Δοκιμάστε ξανά", "αυτόν τον μήνα"],
  be: ["Завершаныя змены", "У гэтым месяцы няма завершаных змен.", "Змены на праверцы яшчэ не ўключаны. Калі час адсутнічае, звярніцеся да кіраўніка.", "Не ўдалося загрузіць вашы даныя.", "Паспрабаваць зноў", "у гэтым месяцы"],
};
export function staffDetails(lang: Lang) { return details[lang]; }
