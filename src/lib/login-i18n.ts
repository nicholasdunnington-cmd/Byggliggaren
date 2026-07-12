import type { Lang } from "./checkin-i18n";

export type LoginDict = {
  title: string;
  subtitle: string;
  bullets: [string, string, string, string];
  counterLabel: string;
  checkinSectionTitle: string;
  checkinSectionSubtitle: string;
  loginSectionTitle: string;
  loginSectionSubtitle: string;
  scanButton: string;
  scanDialogTitle: string;
  scanAimHint: string;
  scanCameraError: string;
  scanNoDetector: string;
  scanHint: string;
  orSignIn: string;
  google: string;
  orEmail: string;
  email: string;
  emailPlaceholder: string;
  sendLink: string;
  sending: string;
  checkInbox: string;
  weSentTo: (email: string) => string;
  useOtherEmail: string;
};

const en: LoginDict = {
  title: "Sign in or create an account",
  subtitle: "No account yet? Use the buttons below – you'll be registered automatically.",
  bullets: [
    "Meets the Swedish Tax Agency's requirements",
    "No ID06 needed",
    "SEK 249/month per project",
    "Cancel anytime",
  ],
  counterLabel: "active projects on Byggliggaren",
  checkinSectionTitle: "Check in to a project",
  checkinSectionSubtitle: "For workers – scan the QR code on the check-in sign.",
  loginSectionTitle: "Sign in to your project",
  loginSectionSubtitle: "For project owners and admins.",
  scanButton: "Scan QR code with camera",
  scanDialogTitle: "Scan check-in code",
  scanAimHint: "Point the camera at the QR code on the check-in sign.",
  scanCameraError: "Could not open the camera. Allow camera access in your browser settings and try again.",
  scanNoDetector: "Your browser doesn't support automatic QR scanning. Use the latest Safari/Chrome.",
  scanHint: "For workers: scan the QR code on the check-in sign",
  orSignIn: "or sign in",
  google: "Sign in with Google",
  orEmail: "or email",
  email: "Email",
  emailPlaceholder: "name@company.com",
  sendLink: "Send sign-in link",
  sending: "Sending…",
  checkInbox: "Check your inbox",
  weSentTo: (e) => `We sent a link to ${e}.`,
  useOtherEmail: "Use another email",
};

const sv: LoginDict = {
  title: "Logga in eller skapa konto",
  subtitle: "Saknar du konto? Använd samma knappar nedan – du registreras automatiskt.",
  bullets: [
    "Möter Skatteverkets krav",
    "Inget ID06 behövs",
    "249 kr/månad per projekt",
    "Säg upp när du vill",
  ],
  counterLabel: "pågående projekt på Byggliggaren",
  checkinSectionTitle: "Checka in på projekt",
  checkinSectionSubtitle: "För arbetare – skanna QR-koden på incheckningsskylten.",
  loginSectionTitle: "Logga in på projekt",
  loginSectionSubtitle: "För projektägare och administratörer.",
  scanButton: "Skanna QR-kod med kameran",
  scanDialogTitle: "Skanna incheckningskod",
  scanAimHint: "Rikta kameran mot QR-koden på incheckningsskylten.",
  scanCameraError: "Kunde inte öppna kameran. Tillåt kameraåtkomst i webbläsarens inställningar och försök igen.",
  scanNoDetector: "Din webbläsare stöder inte automatisk QR-avläsning. Använd Safari/Chrome senaste version.",
  scanHint: "För arbetare: skanna QR-koden på incheckningsskylten",
  orSignIn: "eller logga in",
  google: "Logga in med Google",
  orEmail: "eller e-post",
  email: "E-post",
  emailPlaceholder: "namn@foretag.se",
  sendLink: "Skicka inloggningslänk",
  sending: "Skickar…",
  checkInbox: "Kolla din inkorg",
  weSentTo: (e) => `Vi har skickat en länk till ${e}.`,
  useOtherEmail: "Använd en annan e-post",
};

const no: LoginDict = {
  ...en,
  title: "Logg inn eller opprett konto",
  subtitle: "Har du ingen konto? Bruk knappene under – du registreres automatisk.",
  bullets: ["Oppfyller Skatteetatens krav", "Ingen ID06 nødvendig", "249 SEK/måned per prosjekt", "Si opp når du vil"],
  counterLabel: "aktive prosjekter på Byggliggaren",
  scanHint: "For arbeidere: skann QR-koden på innsjekkingsskiltet",
  orSignIn: "eller logg inn",
  google: "Logg inn med Google",
  orEmail: "eller e-post",
  email: "E-post",
  sendLink: "Send innloggingslenke",
  sending: "Sender…",
  checkInbox: "Sjekk innboksen din",
  weSentTo: (e) => `Vi har sendt en lenke til ${e}.`,
  useOtherEmail: "Bruk en annen e-post",
};

const da: LoginDict = {
  ...en,
  title: "Log ind eller opret konto",
  subtitle: "Har du ingen konto? Brug knapperne nedenfor – du oprettes automatisk.",
  bullets: ["Opfylder skattemyndighedens krav", "Intet ID06 nødvendigt", "249 SEK/måned pr. projekt", "Opsig når du vil"],
  counterLabel: "aktive projekter på Byggliggaren",
  scanHint: "For arbejdere: scan QR-koden på check-in-skiltet",
  orSignIn: "eller log ind",
  google: "Log ind med Google",
  orEmail: "eller e-mail",
  email: "E-mail",
  sendLink: "Send login-link",
  sending: "Sender…",
  checkInbox: "Tjek din indbakke",
  weSentTo: (e) => `Vi har sendt et link til ${e}.`,
  useOtherEmail: "Brug en anden e-mail",
};

const de: LoginDict = {
  ...en,
  title: "Anmelden oder Konto erstellen",
  subtitle: "Noch kein Konto? Verwenden Sie die Schaltflächen unten – Sie werden automatisch registriert.",
  bullets: ["Erfüllt die Anforderungen der schwedischen Steuerbehörde", "Kein ID06 nötig", "249 SEK/Monat pro Projekt", "Jederzeit kündbar"],
  counterLabel: "aktive Projekte auf Byggliggaren",
  scanHint: "Für Arbeiter: QR-Code auf dem Check-in-Schild scannen",
  orSignIn: "oder anmelden",
  google: "Mit Google anmelden",
  orEmail: "oder E-Mail",
  email: "E-Mail",
  sendLink: "Anmeldelink senden",
  sending: "Wird gesendet…",
  checkInbox: "Prüfen Sie Ihren Posteingang",
  weSentTo: (e) => `Wir haben einen Link an ${e} gesendet.`,
  useOtherEmail: "Andere E-Mail verwenden",
};

const fr: LoginDict = {
  ...en,
  title: "Se connecter ou créer un compte",
  subtitle: "Pas encore de compte ? Utilisez les boutons ci-dessous – vous serez inscrit automatiquement.",
  bullets: ["Conforme aux exigences de l'administration fiscale suédoise", "ID06 non requis", "249 SEK/mois par projet", "Résiliez à tout moment"],
  counterLabel: "projets actifs sur Byggliggaren",
  scanHint: "Pour les ouvriers : scannez le QR code du panneau de pointage",
  orSignIn: "ou connectez-vous",
  google: "Se connecter avec Google",
  orEmail: "ou e-mail",
  email: "E-mail",
  sendLink: "Envoyer le lien de connexion",
  sending: "Envoi…",
  checkInbox: "Vérifiez votre boîte de réception",
  weSentTo: (e) => `Nous avons envoyé un lien à ${e}.`,
  useOtherEmail: "Utiliser un autre e-mail",
};

const es: LoginDict = {
  ...en,
  title: "Inicia sesión o crea una cuenta",
  subtitle: "¿No tienes cuenta? Usa los botones de abajo – te registrarás automáticamente.",
  bullets: ["Cumple los requisitos de la Agencia Tributaria sueca", "No se necesita ID06", "249 SEK/mes por proyecto", "Cancela cuando quieras"],
  counterLabel: "proyectos activos en Byggliggaren",
  scanHint: "Para trabajadores: escanea el QR del cartel de check-in",
  orSignIn: "o inicia sesión",
  google: "Iniciar sesión con Google",
  orEmail: "o correo",
  email: "Correo",
  sendLink: "Enviar enlace de acceso",
  sending: "Enviando…",
  checkInbox: "Revisa tu bandeja de entrada",
  weSentTo: (e) => `Hemos enviado un enlace a ${e}.`,
  useOtherEmail: "Usar otro correo",
};

const pt: LoginDict = {
  ...en,
  title: "Entrar ou criar conta",
  subtitle: "Não tem conta? Use os botões abaixo – será registado automaticamente.",
  bullets: ["Cumpre os requisitos da autoridade fiscal sueca", "Sem ID06", "249 SEK/mês por projeto", "Cancele quando quiser"],
  counterLabel: "projetos ativos no Byggliggaren",
  scanHint: "Para trabalhadores: leia o QR do letreiro de check-in",
  orSignIn: "ou inicie sessão",
  google: "Entrar com Google",
  orEmail: "ou e-mail",
  email: "E-mail",
  sendLink: "Enviar link de acesso",
  sending: "A enviar…",
  checkInbox: "Verifique a sua caixa de entrada",
  weSentTo: (e) => `Enviámos um link para ${e}.`,
  useOtherEmail: "Usar outro e-mail",
};

const it: LoginDict = {
  ...en,
  title: "Accedi o crea un account",
  subtitle: "Non hai un account? Usa i pulsanti qui sotto – verrai registrato automaticamente.",
  bullets: ["Soddisfa i requisiti dell'Agenzia delle Entrate svedese", "ID06 non richiesto", "249 SEK/mese per progetto", "Disdici quando vuoi"],
  counterLabel: "progetti attivi su Byggliggaren",
  scanHint: "Per i lavoratori: scansiona il QR del cartello di check-in",
  orSignIn: "o accedi",
  google: "Accedi con Google",
  orEmail: "o email",
  email: "Email",
  sendLink: "Invia link di accesso",
  sending: "Invio…",
  checkInbox: "Controlla la tua casella",
  weSentTo: (e) => `Abbiamo inviato un link a ${e}.`,
  useOtherEmail: "Usa un'altra email",
};

const pl: LoginDict = {
  ...en,
  title: "Zaloguj się lub utwórz konto",
  subtitle: "Nie masz konta? Użyj przycisków poniżej – zostaniesz zarejestrowany automatycznie.",
  bullets: ["Spełnia wymogi szwedzkiego urzędu skarbowego", "ID06 niepotrzebne", "249 SEK/miesiąc za projekt", "Anuluj w dowolnej chwili"],
  counterLabel: "aktywne projekty w Byggliggaren",
  scanHint: "Dla pracowników: zeskanuj kod QR na tablicy meldunkowej",
  orSignIn: "lub zaloguj się",
  google: "Zaloguj przez Google",
  orEmail: "lub e-mail",
  email: "E-mail",
  sendLink: "Wyślij link logowania",
  sending: "Wysyłanie…",
  checkInbox: "Sprawdź swoją skrzynkę",
  weSentTo: (e) => `Wysłaliśmy link na ${e}.`,
  useOtherEmail: "Użyj innego e-maila",
};

const ru: LoginDict = {
  ...en,
  title: "Войти или создать аккаунт",
  subtitle: "Нет аккаунта? Используйте кнопки ниже – регистрация произойдёт автоматически.",
  bullets: ["Соответствует требованиям налоговой Швеции", "ID06 не нужен", "249 SEK/мес. за проект", "Отмена в любое время"],
  counterLabel: "активных проектов в Byggliggaren",
  scanHint: "Для рабочих: отсканируйте QR-код на табличке отметки",
  orSignIn: "или войти",
  google: "Войти через Google",
  orEmail: "или e-mail",
  email: "E-mail",
  sendLink: "Отправить ссылку для входа",
  sending: "Отправка…",
  checkInbox: "Проверьте почту",
  weSentTo: (e) => `Мы отправили ссылку на ${e}.`,
  useOtherEmail: "Использовать другой e-mail",
};

const uk: LoginDict = {
  ...en,
  title: "Увійти або створити акаунт",
  subtitle: "Немає акаунта? Скористайтесь кнопками нижче – реєстрація автоматична.",
  bullets: ["Відповідає вимогам податкової Швеції", "ID06 не потрібен", "249 SEK/міс за проєкт", "Скасуйте будь-коли"],
  counterLabel: "активних проєктів на Byggliggaren",
  scanHint: "Для працівників: скануйте QR-код на табличці",
  orSignIn: "або увійти",
  google: "Увійти через Google",
  orEmail: "або e-mail",
  email: "E-mail",
  sendLink: "Надіслати посилання для входу",
  sending: "Надсилання…",
  checkInbox: "Перевірте пошту",
  weSentTo: (e) => `Ми надіслали посилання на ${e}.`,
  useOtherEmail: "Використати інший e-mail",
};

const ar: LoginDict = {
  ...en,
  title: "تسجيل الدخول أو إنشاء حساب",
  subtitle: "ليس لديك حساب؟ استخدم الأزرار أدناه – سيتم تسجيلك تلقائيًا.",
  bullets: ["يستوفي متطلبات مصلحة الضرائب السويدية", "لا يلزم ID06", "249 كرونة/شهر لكل مشروع", "إلغاء في أي وقت"],
  counterLabel: "مشاريع نشطة على Byggliggaren",
  scanHint: "للعمال: امسح رمز QR على لوحة تسجيل الحضور",
  orSignIn: "أو تسجيل الدخول",
  google: "تسجيل الدخول بواسطة Google",
  orEmail: "أو البريد الإلكتروني",
  email: "البريد الإلكتروني",
  sendLink: "إرسال رابط تسجيل الدخول",
  sending: "جارٍ الإرسال…",
  checkInbox: "تحقق من صندوق الوارد",
  weSentTo: (e) => `أرسلنا رابطًا إلى ${e}.`,
  useOtherEmail: "استخدم بريدًا آخر",
};

const tr: LoginDict = {
  ...en,
  title: "Giriş yap veya hesap oluştur",
  subtitle: "Hesabın yok mu? Aşağıdaki düğmeleri kullan – otomatik olarak kaydolursun.",
  bullets: ["İsveç Vergi Dairesi gereksinimlerini karşılar", "ID06 gerekmez", "Proje başına 249 SEK/ay", "İstediğin zaman iptal et"],
  counterLabel: "Byggliggaren'da aktif proje",
  scanHint: "İşçiler için: giriş tabelasındaki QR kodu tara",
  orSignIn: "veya giriş yap",
  google: "Google ile giriş yap",
  orEmail: "veya e-posta",
  email: "E-posta",
  sendLink: "Giriş bağlantısı gönder",
  sending: "Gönderiliyor…",
  checkInbox: "Gelen kutunu kontrol et",
  weSentTo: (e) => `${e} adresine bir bağlantı gönderdik.`,
  useOtherEmail: "Başka e-posta kullan",
};

export const LOGIN_DICTS: Record<Lang, LoginDict> = {
  sv, no, da, en, de, fr, es, pt, it, pl, ru, uk, ar, tr,
  hu: en, et: en, lv: en, lt: en, hr: en, bs: en, el: en, be: ru,
};
