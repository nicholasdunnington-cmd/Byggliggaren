import type { Lang } from "./checkin-i18n";

export function rememberedPerson(stored: string | null, ids: readonly string[], kiosk: boolean): string {
  return !kiosk && stored && ids.includes(stored) ? stored : "";
}

export const PERSONAL_CHECKIN_TEXT: Record<Lang, { scan: string; change: string }> = {
  sv: { scan: "Skanna annat projekt", change: "Byt person" },
  no: { scan: "Skann et annet prosjekt", change: "Bytt person" },
  da: { scan: "Scan et andet projekt", change: "Skift person" },
  en: { scan: "Scan another project", change: "Change person" },
  de: { scan: "Anderes Projekt scannen", change: "Person wechseln" },
  fr: { scan: "Scanner un autre projet", change: "Changer de personne" },
  es: { scan: "Escanear otro proyecto", change: "Cambiar de persona" },
  pt: { scan: "Ler outro projeto", change: "Mudar de pessoa" },
  ru: { scan: "Сканировать другой объект", change: "Выбрать другого человека" },
  pl: { scan: "Zeskanuj inny projekt", change: "Zmień osobę" },
  hu: { scan: "Másik projekt beolvasása", change: "Személyváltás" },
  it: { scan: "Scansiona un altro progetto", change: "Cambia persona" },
  et: { scan: "Skanni teine projekt", change: "Vaheta inimest" },
  lv: { scan: "Skenēt citu projektu", change: "Mainīt personu" },
  lt: { scan: "Nuskaityti kitą projektą", change: "Keisti asmenį" },
  hr: { scan: "Skeniraj drugi projekt", change: "Promijeni osobu" },
  bs: { scan: "Skeniraj drugi projekt", change: "Promijeni osobu" },
  ar: { scan: "امسح رمز مشروع آخر", change: "تغيير الشخص" },
  tr: { scan: "Başka bir projeyi tara", change: "Kişiyi değiştir" },
  uk: { scan: "Сканувати інший об’єкт", change: "Вибрати іншу людину" },
  el: { scan: "Σάρωση άλλου έργου", change: "Αλλαγή προσώπου" },
  be: { scan: "Сканаваць іншы аб’ект", change: "Выбраць іншага чалавека" },
};