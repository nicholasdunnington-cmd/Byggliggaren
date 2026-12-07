import type { Lang } from "./checkin-i18n";

export type ScanDict = {
  openingCamera: string;
  blackHint: string;
  startCamera: string;
  startHint: string;
  photoButton: string;
  manualLabel: string;
  openButton: string;
  close: string;
  torch: string;
  photoShort: string;
  manualToggle: string;
  notCheckinCode: string;
  couldNotRead: string;
  noQrInImage: string;
  couldNotReadImage: string;
  cameraDenied: string;
  noCamera: string;
  cameraBusy: string;
};

const en: ScanDict = {
  openingCamera: "Opening camera…",
  blackHint: "If the camera view is black: tap Start camera below.",
  startCamera: "Start camera",
  startHint: "Tap Start camera if the camera view isn't showing yet.",
  photoButton: "Take/upload a photo of the QR code",
  manualLabel: "If the camera doesn't work: paste the link or code from the sign",
  openButton: "Open",
  close: "Close",
  torch: "Light",
  photoShort: "Choose photo",
  manualToggle: "Enter code",
  notCheckinCode: "The QR code doesn't look like a Byggliggaren check-in.",
  couldNotRead: "Could not read the QR code.",
  noQrInImage: "No QR code found in the image. Try a clearer photo.",
  couldNotReadImage: "Could not read the image.",
  cameraDenied:
    "Camera access denied. Allow the camera for Byggliggaren in your browser/system settings and try again.",
  noCamera: "No camera found on this device.",
  cameraBusy: "The camera is used by another app. Close other camera apps and try again.",
};

const sv: ScanDict = {
  openingCamera: "Öppnar kamera…",
  blackHint: "Om kamerabilden är svart: tryck Starta kamera nedan.",
  startCamera: "Starta kamera",
  startHint: "Tryck Starta kamera om appen inte redan visar kamerabilden.",
  photoButton: "Ta/ladda upp foto av QR-koden",
  manualLabel: "Om kameran inte fungerar: klistra in länken eller koden från skylten",
  openButton: "Öppna",
  close: "Stäng",
  torch: "Lampa",
  photoShort: "Välj bild",
  manualToggle: "Skriv in kod",
  notCheckinCode: "QR-koden verkar inte vara en Byggliggaren-incheckning.",
  couldNotRead: "Kunde inte läsa QR-koden.",
  noQrInImage: "Ingen QR-kod hittades i bilden. Prova ett tydligare foto.",
  couldNotReadImage: "Kunde inte läsa bilden.",
  cameraDenied:
    "Kameraåtkomst nekad. Tillåt kameran för Byggliggaren i webbläsarens/systemets inställningar och försök igen.",
  noCamera: "Ingen kamera hittades på enheten.",
  cameraBusy: "Kameran används av en annan app. Stäng andra kameraappar och försök igen.",
};

const no: ScanDict = {
  openingCamera: "Åpner kamera…",
  blackHint: "Hvis kamerabildet er svart: trykk Start kamera nedenfor.",
  startCamera: "Start kamera",
  startHint: "Trykk Start kamera hvis kamerabildet ikke vises.",
  photoButton: "Ta/last opp bilde av QR-koden",
  manualLabel: "Hvis kameraet ikke fungerer: lim inn lenken eller koden fra skiltet",
  openButton: "Åpne",
  close: "Lukk",
  torch: "Lys",
  photoShort: "Velg bilde",
  manualToggle: "Skriv inn kode",
  notCheckinCode: "QR-koden ser ikke ut som en Byggliggaren-innsjekking.",
  couldNotRead: "Kunne ikke lese QR-koden.",
  noQrInImage: "Ingen QR-kode funnet i bildet. Prøv et tydeligere bilde.",
  couldNotReadImage: "Kunne ikke lese bildet.",
  cameraDenied: "Kameratilgang avslått. Tillat kameraet i innstillingene og prøv igjen.",
  noCamera: "Fant ingen kamera på enheten.",
  cameraBusy: "Kameraet brukes av en annen app. Lukk andre kameraapper og prøv igjen.",
};

const da: ScanDict = {
  openingCamera: "Åbner kamera…",
  blackHint: "Hvis kamerabilledet er sort: tryk Start kamera nedenfor.",
  startCamera: "Start kamera",
  startHint: "Tryk Start kamera, hvis kamerabilledet ikke vises.",
  photoButton: "Tag/upload foto af QR-koden",
  manualLabel: "Hvis kameraet ikke virker: indsæt linket eller koden fra skiltet",
  openButton: "Åbn",
  close: "Luk",
  torch: "Lys",
  photoShort: "Vælg billede",
  manualToggle: "Indtast kode",
  notCheckinCode: "QR-koden ser ikke ud som et Byggliggaren-check-ind.",
  couldNotRead: "Kunne ikke læse QR-koden.",
  noQrInImage: "Ingen QR-kode fundet i billedet. Prøv et tydeligere foto.",
  couldNotReadImage: "Kunne ikke læse billedet.",
  cameraDenied: "Kameraadgang nægtet. Tillad kameraet i indstillingerne og prøv igen.",
  noCamera: "Der blev ikke fundet noget kamera på enheden.",
  cameraBusy: "Kameraet bruges af en anden app. Luk andre kameraapps og prøv igen.",
};

const de: ScanDict = {
  openingCamera: "Kamera wird geöffnet…",
  blackHint: "Wenn das Kamerabild schwarz ist: unten auf Kamera starten tippen.",
  startCamera: "Kamera starten",
  startHint: "Tippe auf Kamera starten, wenn das Kamerabild nicht erscheint.",
  photoButton: "Foto des QR-Codes aufnehmen/hochladen",
  manualLabel: "Wenn die Kamera nicht funktioniert: Link oder Code vom Schild einfügen",
  openButton: "Öffnen",
  close: "Schließen",
  torch: "Licht",
  photoShort: "Foto wählen",
  manualToggle: "Code eingeben",
  notCheckinCode: "Der QR-Code scheint kein Byggliggaren-Check-in zu sein.",
  couldNotRead: "QR-Code konnte nicht gelesen werden.",
  noQrInImage: "Kein QR-Code im Bild gefunden. Versuche ein deutlicheres Foto.",
  couldNotReadImage: "Bild konnte nicht gelesen werden.",
  cameraDenied: "Kamerazugriff verweigert. Erlaube die Kamera in den Einstellungen und versuche es erneut.",
  noCamera: "Keine Kamera auf dem Gerät gefunden.",
  cameraBusy: "Die Kamera wird von einer anderen App verwendet. Schließe andere Kamera-Apps.",
};

const fr: ScanDict = {
  openingCamera: "Ouverture de la caméra…",
  blackHint: "Si l'image est noire : appuyez sur Démarrer la caméra ci-dessous.",
  startCamera: "Démarrer la caméra",
  startHint: "Appuyez sur Démarrer la caméra si l'image ne s'affiche pas.",
  photoButton: "Prendre/téléverser une photo du QR code",
  manualLabel: "Si la caméra ne fonctionne pas : collez le lien ou le code du panneau",
  openButton: "Ouvrir",
  close: "Fermer",
  torch: "Lampe",
  photoShort: "Choisir une photo",
  manualToggle: "Saisir le code",
  notCheckinCode: "Ce QR code ne semble pas être un enregistrement Byggliggaren.",
  couldNotRead: "Impossible de lire le QR code.",
  noQrInImage: "Aucun QR code trouvé dans l'image. Essayez une photo plus nette.",
  couldNotReadImage: "Impossible de lire l'image.",
  cameraDenied: "Accès à la caméra refusé. Autorisez la caméra dans les réglages et réessayez.",
  noCamera: "Aucune caméra trouvée sur l'appareil.",
  cameraBusy: "La caméra est utilisée par une autre application. Fermez-la et réessayez.",
};

const es: ScanDict = {
  openingCamera: "Abriendo la cámara…",
  blackHint: "Si la imagen está en negro: pulsa Iniciar cámara abajo.",
  startCamera: "Iniciar cámara",
  startHint: "Pulsa Iniciar cámara si la imagen no aparece.",
  photoButton: "Hacer/subir una foto del código QR",
  manualLabel: "Si la cámara no funciona: pega el enlace o el código del cartel",
  openButton: "Abrir",
  close: "Cerrar",
  torch: "Luz",
  photoShort: "Elegir foto",
  manualToggle: "Escribir código",
  notCheckinCode: "El código QR no parece ser un registro de Byggliggaren.",
  couldNotRead: "No se pudo leer el código QR.",
  noQrInImage: "No se encontró ningún código QR en la imagen. Prueba una foto más nítida.",
  couldNotReadImage: "No se pudo leer la imagen.",
  cameraDenied: "Acceso a la cámara denegado. Permite la cámara en los ajustes e inténtalo de nuevo.",
  noCamera: "No se encontró ninguna cámara en el dispositivo.",
  cameraBusy: "La cámara está en uso por otra app. Ciérrala e inténtalo de nuevo.",
};

const pt: ScanDict = {
  openingCamera: "A abrir a câmara…",
  blackHint: "Se a imagem estiver preta: toque em Iniciar câmara abaixo.",
  startCamera: "Iniciar câmara",
  startHint: "Toque em Iniciar câmara se a imagem não aparecer.",
  photoButton: "Tirar/enviar foto do código QR",
  manualLabel: "Se a câmara não funcionar: cole o link ou o código da placa",
  openButton: "Abrir",
  close: "Fechar",
  torch: "Luz",
  photoShort: "Escolher foto",
  manualToggle: "Escrever código",
  notCheckinCode: "O código QR não parece ser um check-in do Byggliggaren.",
  couldNotRead: "Não foi possível ler o código QR.",
  noQrInImage: "Nenhum código QR encontrado na imagem. Tente uma foto mais nítida.",
  couldNotReadImage: "Não foi possível ler a imagem.",
  cameraDenied: "Acesso à câmara negado. Permita a câmara nas configurações e tente novamente.",
  noCamera: "Nenhuma câmara encontrada no dispositivo.",
  cameraBusy: "A câmara está a ser usada por outra app. Feche-a e tente novamente.",
};

const it: ScanDict = {
  openingCamera: "Apertura fotocamera…",
  blackHint: "Se l'immagine è nera: tocca Avvia fotocamera qui sotto.",
  startCamera: "Avvia fotocamera",
  startHint: "Tocca Avvia fotocamera se l'immagine non appare.",
  photoButton: "Scatta/carica una foto del codice QR",
  manualLabel: "Se la fotocamera non funziona: incolla il link o il codice dal cartello",
  openButton: "Apri",
  close: "Chiudi",
  torch: "Luce",
  photoShort: "Scegli foto",
  manualToggle: "Inserisci codice",
  notCheckinCode: "Il codice QR non sembra un check-in Byggliggaren.",
  couldNotRead: "Impossibile leggere il codice QR.",
  noQrInImage: "Nessun codice QR trovato nell'immagine. Prova una foto più nitida.",
  couldNotReadImage: "Impossibile leggere l'immagine.",
  cameraDenied: "Accesso alla fotocamera negato. Consenti la fotocamera nelle impostazioni e riprova.",
  noCamera: "Nessuna fotocamera trovata sul dispositivo.",
  cameraBusy: "La fotocamera è usata da un'altra app. Chiudila e riprova.",
};

const pl: ScanDict = {
  openingCamera: "Otwieranie kamery…",
  blackHint: "Jeśli obraz jest czarny: naciśnij Uruchom kamerę poniżej.",
  startCamera: "Uruchom kamerę",
  startHint: "Naciśnij Uruchom kamerę, jeśli obraz się nie pojawia.",
  photoButton: "Zrób/wgraj zdjęcie kodu QR",
  manualLabel: "Jeśli kamera nie działa: wklej link lub kod z tablicy",
  openButton: "Otwórz",
  close: "Zamknij",
  torch: "Latarka",
  photoShort: "Wybierz zdjęcie",
  manualToggle: "Wpisz kod",
  notCheckinCode: "Ten kod QR nie wygląda na rejestrację Byggliggaren.",
  couldNotRead: "Nie udało się odczytać kodu QR.",
  noQrInImage: "Nie znaleziono kodu QR na zdjęciu. Spróbuj wyraźniejszego zdjęcia.",
  couldNotReadImage: "Nie udało się odczytać zdjęcia.",
  cameraDenied: "Brak dostępu do kamery. Zezwól na kamerę w ustawieniach i spróbuj ponownie.",
  noCamera: "Nie znaleziono kamery w urządzeniu.",
  cameraBusy: "Kamera jest używana przez inną aplikację. Zamknij ją i spróbuj ponownie.",
};

const ru: ScanDict = {
  openingCamera: "Открываем камеру…",
  blackHint: "Если изображение чёрное: нажмите «Включить камеру» ниже.",
  startCamera: "Включить камеру",
  startHint: "Нажмите «Включить камеру», если изображение не появилось.",
  photoButton: "Сфотографировать/загрузить фото QR-кода",
  manualLabel: "Если камера не работает: вставьте ссылку или код с таблички",
  openButton: "Открыть",
  close: "Закрыть",
  torch: "Фонарик",
  photoShort: "Выбрать фото",
  manualToggle: "Ввести код",
  notCheckinCode: "Похоже, это не QR-код регистрации Byggliggaren.",
  couldNotRead: "Не удалось прочитать QR-код.",
  noQrInImage: "QR-код не найден на изображении. Попробуйте более чёткое фото.",
  couldNotReadImage: "Не удалось прочитать изображение.",
  cameraDenied: "Доступ к камере запрещён. Разрешите камеру в настройках и попробуйте снова.",
  noCamera: "Камера на устройстве не найдена.",
  cameraBusy: "Камера используется другим приложением. Закройте его и попробуйте снова.",
};

const uk: ScanDict = {
  openingCamera: "Відкриваємо камеру…",
  blackHint: "Якщо зображення чорне: натисніть «Увімкнути камеру» нижче.",
  startCamera: "Увімкнути камеру",
  startHint: "Натисніть «Увімкнути камеру», якщо зображення не з'явилося.",
  photoButton: "Зробити/завантажити фото QR-коду",
  manualLabel: "Якщо камера не працює: вставте посилання або код з таблички",
  openButton: "Відкрити",
  close: "Закрити",
  torch: "Ліхтарик",
  photoShort: "Вибрати фото",
  manualToggle: "Ввести код",
  notCheckinCode: "Схоже, це не QR-код реєстрації Byggliggaren.",
  couldNotRead: "Не вдалося прочитати QR-код.",
  noQrInImage: "QR-код не знайдено на зображенні. Спробуйте чіткіше фото.",
  couldNotReadImage: "Не вдалося прочитати зображення.",
  cameraDenied: "Доступ до камери заборонено. Дозвольте камеру в налаштуваннях і спробуйте знову.",
  noCamera: "Камеру на пристрої не знайдено.",
  cameraBusy: "Камера використовується іншим застосунком. Закрийте його та спробуйте знову.",
};

const be: ScanDict = {
  ...ru,
  openingCamera: "Адкрываем камеру…",
  startCamera: "Уключыць камеру",
  openButton: "Адкрыць",
  close: "Зачыніць",
  torch: "Ліхтарык",
  photoShort: "Выбраць фота",
  manualToggle: "Увесці код",
};

const hu: ScanDict = {
  openingCamera: "Kamera megnyitása…",
  blackHint: "Ha a kamerakép fekete: koppints az alábbi Kamera indítása gombra.",
  startCamera: "Kamera indítása",
  startHint: "Koppints a Kamera indítása gombra, ha a kép nem jelenik meg.",
  photoButton: "Fotó készítése/feltöltése a QR-kódról",
  manualLabel: "Ha a kamera nem működik: illeszd be a táblán lévő linket vagy kódot",
  openButton: "Megnyitás",
  close: "Bezárás",
  torch: "Lámpa",
  photoShort: "Fotó választása",
  manualToggle: "Kód beírása",
  notCheckinCode: "Ez a QR-kód nem tűnik Byggliggaren bejelentkezésnek.",
  couldNotRead: "Nem sikerült beolvasni a QR-kódot.",
  noQrInImage: "Nem található QR-kód a képen. Próbálj élesebb fotót.",
  couldNotReadImage: "Nem sikerült beolvasni a képet.",
  cameraDenied: "Kamera-hozzáférés megtagadva. Engedélyezd a kamerát a beállításokban.",
  noCamera: "Nem található kamera az eszközön.",
  cameraBusy: "A kamerát másik alkalmazás használja. Zárd be, és próbáld újra.",
};

const et: ScanDict = {
  openingCamera: "Kaamera avamine…",
  blackHint: "Kui pilt on must: vajuta allpool Käivita kaamera.",
  startCamera: "Käivita kaamera",
  startHint: "Vajuta Käivita kaamera, kui pilti ei kuvata.",
  photoButton: "Tee/lae üles foto QR-koodist",
  manualLabel: "Kui kaamera ei tööta: kleebi sildilt link või kood",
  openButton: "Ava",
  close: "Sulge",
  torch: "Valgus",
  photoShort: "Vali foto",
  manualToggle: "Sisesta kood",
  notCheckinCode: "See QR-kood ei näi olevat Byggliggareni sissekanne.",
  couldNotRead: "QR-koodi ei õnnestunud lugeda.",
  noQrInImage: "Pildil ei leitud QR-koodi. Proovi selgemat fotot.",
  couldNotReadImage: "Pilti ei õnnestunud lugeda.",
  cameraDenied: "Kaamera juurdepääs keelatud. Luba kaamera seadetes ja proovi uuesti.",
  noCamera: "Seadmes ei leitud kaamerat.",
  cameraBusy: "Kaamerat kasutab teine rakendus. Sulge see ja proovi uuesti.",
};

const lv: ScanDict = {
  openingCamera: "Atver kameru…",
  blackHint: "Ja attēls ir melns: nospied Sākt kameru zemāk.",
  startCamera: "Sākt kameru",
  startHint: "Nospied Sākt kameru, ja attēls neparādās.",
  photoButton: "Uzņemt/augšupielādēt QR koda foto",
  manualLabel: "Ja kamera nedarbojas: ielīmē saiti vai kodu no zīmes",
  openButton: "Atvērt",
  close: "Aizvērt",
  torch: "Gaisma",
  photoShort: "Izvēlēties foto",
  manualToggle: "Ievadīt kodu",
  notCheckinCode: "Šis QR kods, šķiet, nav Byggliggaren reģistrācija.",
  couldNotRead: "Neizdevās nolasīt QR kodu.",
  noQrInImage: "Attēlā nav atrasts QR kods. Pamēģini skaidrāku foto.",
  couldNotReadImage: "Neizdevās nolasīt attēlu.",
  cameraDenied: "Piekļuve kamerai liegta. Atļauj kameru iestatījumos un mēģini vēlreiz.",
  noCamera: "Ierīcē nav atrasta kamera.",
  cameraBusy: "Kameru izmanto cita lietotne. Aizver to un mēģini vēlreiz.",
};

const lt: ScanDict = {
  openingCamera: "Atidaroma kamera…",
  blackHint: "Jei vaizdas juodas: paspauskite Įjungti kamerą žemiau.",
  startCamera: "Įjungti kamerą",
  startHint: "Paspauskite Įjungti kamerą, jei vaizdas nerodomas.",
  photoButton: "Nufotografuoti/įkelti QR kodo foto",
  manualLabel: "Jei kamera neveikia: įklijuokite nuorodą arba kodą iš ženklo",
  openButton: "Atidaryti",
  close: "Uždaryti",
  torch: "Šviesa",
  photoShort: "Pasirinkti nuotrauką",
  manualToggle: "Įvesti kodą",
  notCheckinCode: "Atrodo, kad tai ne Byggliggaren registracijos QR kodas.",
  couldNotRead: "Nepavyko nuskaityti QR kodo.",
  noQrInImage: "Vaizde QR kodas nerastas. Pabandykite aiškesnę nuotrauką.",
  couldNotReadImage: "Nepavyko nuskaityti vaizdo.",
  cameraDenied: "Prieiga prie kameros uždrausta. Leiskite kamerą nustatymuose ir bandykite vėl.",
  noCamera: "Įrenginyje kamera nerasta.",
  cameraBusy: "Kamerą naudoja kita programa. Uždarykite ją ir bandykite vėl.",
};

const hr: ScanDict = {
  openingCamera: "Otvaranje kamere…",
  blackHint: "Ako je slika crna: pritisnite Pokreni kameru ispod.",
  startCamera: "Pokreni kameru",
  startHint: "Pritisnite Pokreni kameru ako se slika ne prikazuje.",
  photoButton: "Slikaj/učitaj fotografiju QR koda",
  manualLabel: "Ako kamera ne radi: zalijepite link ili kod s ploče",
  openButton: "Otvori",
  close: "Zatvori",
  torch: "Svjetlo",
  photoShort: "Odaberi fotografiju",
  manualToggle: "Upiši kod",
  notCheckinCode: "QR kod ne izgleda kao Byggliggaren prijava.",
  couldNotRead: "Nije moguće pročitati QR kod.",
  noQrInImage: "Na slici nije pronađen QR kod. Pokušajte s jasnijom fotografijom.",
  couldNotReadImage: "Nije moguće pročitati sliku.",
  cameraDenied: "Pristup kameri odbijen. Dozvolite kameru u postavkama i pokušajte ponovno.",
  noCamera: "Na uređaju nije pronađena kamera.",
  cameraBusy: "Kameru koristi druga aplikacija. Zatvorite ju i pokušajte ponovno.",
};

const bs: ScanDict = { ...hr };

const el: ScanDict = {
  openingCamera: "Άνοιγμα κάμερας…",
  blackHint: "Αν η εικόνα είναι μαύρη: πατήστε Έναρξη κάμερας παρακάτω.",
  startCamera: "Έναρξη κάμερας",
  startHint: "Πατήστε Έναρξη κάμερας αν δεν εμφανίζεται η εικόνα.",
  photoButton: "Λήψη/μεταφόρτωση φωτογραφίας του QR κωδικού",
  manualLabel: "Αν η κάμερα δεν λειτουργεί: επικολλήστε τον σύνδεσμο ή τον κωδικό από την πινακίδα",
  openButton: "Άνοιγμα",
  close: "Κλείσιμο",
  torch: "Φακός",
  photoShort: "Επιλογή φωτογραφίας",
  manualToggle: "Εισαγωγή κωδικού",
  notCheckinCode: "Ο κωδικός QR δεν φαίνεται να είναι check-in του Byggliggaren.",
  couldNotRead: "Δεν ήταν δυνατή η ανάγνωση του QR κωδικού.",
  noQrInImage: "Δεν βρέθηκε QR κωδικός στην εικόνα. Δοκιμάστε καθαρότερη φωτογραφία.",
  couldNotReadImage: "Δεν ήταν δυνατή η ανάγνωση της εικόνας.",
  cameraDenied: "Η πρόσβαση στην κάμερα απορρίφθηκε. Επιτρέψτε την κάμερα στις ρυθμίσεις.",
  noCamera: "Δεν βρέθηκε κάμερα στη συσκευή.",
  cameraBusy: "Η κάμερα χρησιμοποιείται από άλλη εφαρμογή. Κλείστε την και δοκιμάστε ξανά.",
};

const tr: ScanDict = {
  openingCamera: "Kamera açılıyor…",
  blackHint: "Kamera görüntüsü siyahsa: aşağıdaki Kamerayı başlat düğmesine dokunun.",
  startCamera: "Kamerayı başlat",
  startHint: "Görüntü gelmiyorsa Kamerayı başlat düğmesine dokunun.",
  photoButton: "QR kodun fotoğrafını çek/yükle",
  manualLabel: "Kamera çalışmıyorsa: tabelanın bağlantısını veya kodunu yapıştırın",
  openButton: "Aç",
  close: "Kapat",
  torch: "Fener",
  photoShort: "Fotoğraf seç",
  manualToggle: "Kod gir",
  notCheckinCode: "QR kod bir Byggliggaren girişi gibi görünmüyor.",
  couldNotRead: "QR kod okunamadı.",
  noQrInImage: "Görüntüde QR kod bulunamadı. Daha net bir fotoğraf deneyin.",
  couldNotReadImage: "Görüntü okunamadı.",
  cameraDenied: "Kamera erişimi reddedildi. Ayarlardan kameraya izin verin ve tekrar deneyin.",
  noCamera: "Cihazda kamera bulunamadı.",
  cameraBusy: "Kamera başka bir uygulama tarafından kullanılıyor. Kapatıp tekrar deneyin.",
};

const ar: ScanDict = {
  openingCamera: "جارٍ تشغيل الكاميرا…",
  blackHint: "إذا كانت الصورة سوداء: اضغط على بدء الكاميرا أدناه.",
  startCamera: "بدء الكاميرا",
  startHint: "اضغط على بدء الكاميرا إذا لم تظهر صورة الكاميرا.",
  photoButton: "التقط/ارفع صورة لرمز QR",
  manualLabel: "إذا لم تعمل الكاميرا: الصق الرابط أو الرمز من اللوحة",
  openButton: "افتح",
  close: "إغلاق",
  torch: "المصباح",
  photoShort: "اختيار صورة",
  manualToggle: "إدخال الرمز",
  notCheckinCode: "لا يبدو أن رمز QR خاص بتسجيل Byggliggaren.",
  couldNotRead: "تعذّر قراءة رمز QR.",
  noQrInImage: "لم يتم العثور على رمز QR في الصورة. جرّب صورة أوضح.",
  couldNotReadImage: "تعذّر قراءة الصورة.",
  cameraDenied: "تم رفض الوصول إلى الكاميرا. اسمح بالكاميرا في الإعدادات وحاول مرة أخرى.",
  noCamera: "لم يتم العثور على كاميرا في الجهاز.",
  cameraBusy: "الكاميرا مستخدمة بواسطة تطبيق آخر. أغلقه وحاول مرة أخرى.",
};

export const SCAN_DICTS: Record<Lang, ScanDict> = {
  sv, no, da, en, de, fr, es, pt, ru, pl, hu, it, et, lv, lt, hr, bs, ar, tr, uk, el, be,
};

export function scanDict(lang?: Lang): ScanDict {
  return (lang && SCAN_DICTS[lang]) || sv;
}
