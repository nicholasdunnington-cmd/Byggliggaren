import { randomUuid } from "@/lib/random-uuid";
import { KioskControls } from "@/components/checkin/KioskControls";
import { LocationHelpDialog } from "@/components/checkin/LocationHelpDialog";
import { CheckinPersonPicker } from "@/components/checkin/CheckinPersonPicker";
import { QrScanButton } from "@/components/QrScanButton";
import { LOGIN_DICTS } from "@/lib/login-i18n";
import { PERSONAL_CHECKIN_TEXT, rememberedPerson } from "@/lib/checkin-personal";
import { isCheckinKiosk, KIOSK_CONFIRMATION_MS, KIOSK_IDLE_MS } from "@/lib/checkin-kiosk";
import { checkinBlock, KIOSK_KEY_RE } from "@/lib/checkin-method";
import { getPosition, getPrecisePosition, readLocation, type Pos, type PositionFailure } from "@/lib/checkin-position";
import { surelyWithinRadius, withinLocationRadius } from "@/lib/location-check";
import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { CheckoutReminderOffer } from "@/components/CheckoutReminderOffer";
import { AppCheckoutReminder } from "@/components/AppCheckoutReminder";
import { CHECKOUT_INTENT_EVENT, cancelCheckoutNotification, takeCheckoutIntent } from "@/lib/app-checkout-notification";
import { clearWorkerProfile, loadWorkerProfile, matchProfileCompany, saveWorkerProfile, workerProfileAvailable } from "@/lib/app-worker-profile";
import { haptic } from "@/lib/haptics";
import { splitRole } from "@/lib/safety-roles";
import { isPersonalPhone } from "@/lib/push-client";
import { rememberCheckinToken } from "@/lib/app-shortcuts";
import { useServerFn } from "@tanstack/react-start";
import {
  getCheckinDirectory,
  getMyCheckinStatus,
  recordCheckIn,
  selfRegisterEmployee,
} from "@/lib/checkin.functions";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { FormDialogContent } from "@/components/FormDialogContent";
import { LogIn, LogOut, CheckCircle2, UserPlus, Languages, X, MapPin, BookUser, ClipboardCheck, FileText, Clock, DoorOpen, IdCard } from "lucide-react";
import { DICTS, LANGUAGES, OWNER_ACTIVATE, RTL_LANGS, detectLang, type Lang } from "@/lib/checkin-i18n";
import { fillWorkerText, workerDict } from "@/lib/worker-i18n";
import { workerPagesDict } from "@/lib/worker-pages-i18n";
import { idScanDict } from "@/lib/id-scan-i18n";
import { supabase } from "@/integrations/supabase/client";
import { InstallAppButton } from "@/components/InstallAppButton";
import { StoreBadges } from "@/components/StoreBadges";
import { BYGGLIGGAREN_STORE_LINKS, RESTAURANGBOKEN_STORE_LINKS } from "@/lib/app-store-links";
import { RecommendButton } from "@/components/RecommendButton";
import { ReviewPrompt } from "@/components/ReviewPrompt";
import { getWorkerDocumentsAvailability } from "@/lib/documents-access.functions";
import { getWorkerReviewEligibility } from "@/lib/review-prompt.functions";


import { sendOrQueueCheckin, installOfflineFlusher, getQueueSize } from "@/lib/checkin-offline";
import logo from "@/assets/logo.webp";
import pizzaLogo from "@/assets/pizza-logo.webp";
import loggenIcon from "@/assets/personalloggen-icon.png.asset.json";
import restaurantWordmark from "@/assets/restaurangboken-wordmark.jpg.asset.json";
import { getSiteBrand } from "@/lib/site-brand";
import { useHideOnScroll } from "@/hooks/use-hide-on-scroll";
import { IdScanDialog } from "@/components/IdScanDialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreVertical, ScanLine } from "lucide-react";
import { haversineMeters } from "@/lib/location.types";
import { prepareSafetyPlan } from "@/lib/safety-plan.functions";
import { SafetyPlanGate } from "@/components/SafetyPlanGate";
import { getWorkerCompletion } from "@/lib/data-quality.functions";
import { WorkerCompletionDialog } from "@/components/WorkerCompletionDialog";
import { readAppMode, useAppMode } from "@/lib/app-mode";
import { appWebManagedText } from "@/lib/app-identity";
import { readAppWorksite, rememberAppWorksite } from "@/lib/app-worksite";
import { getAppWorksiteOffer, switchAppWorksite } from "@/lib/app-worksite.functions";
import { askConfirm } from "@/components/ConfirmHost";

/** Egen mobil: pekskärm + smal skärm + mobil user-agent. Surfplattor/datorer i boden räknas inte. */
export const Route = createFileRoute("/checkin/$token")({
  head: () => ({
    meta: [
      { title: getSiteBrand() === "personalloggen" ? "Incheckning | restaurangboken.se" : getSiteBrand() === "pizza" ? "Incheckning | Pizzaregistret" : "Incheckning | Byggliggaren" },
      { name: "description", content: "Checka in och ut på byggarbetsplatsen med QR-kod. Sidan finns på 22 språk." },
      { name: "robots", content: "noindex, nofollow" },
      { name: "google", content: "notranslate" },
      { property: "og:title", content: getSiteBrand() === "personalloggen" ? "Incheckning | restaurangboken.se" : getSiteBrand() === "pizza" ? "Incheckning | Pizzaregistret" : "Incheckning | Byggliggaren" },
      { property: "og:description", content: "Checka in och ut på byggarbetsplatsen med QR-kod." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { kiosk?: string; k?: string } => {
    if (!isCheckinKiosk(search["kiosk"])) return {};
    // k = verksamhetens nyckel i stämpelklockans länk; sparas på surfplattan och tas sedan bort ur adressen.
    const k = search["k"];
    return typeof k === "string" && KIOSK_KEY_RE.test(k) ? { kiosk: "1", k } : { kiosk: "1" };
  },
  component: Checkin,
});


// Warm up the position in the background (no UI blocking).
function primeLocation(precise: boolean) {
  void getPosition(15000, 60000, precise);
}

async function locationPermission(): Promise<PermissionState | null> {
  try {
    const p = await (navigator as any).permissions?.query({ name: "geolocation" });
    return p?.state ?? null;
  } catch {
    return null;
  }
}


/** Restaurangbokens stöttande passråd; övriga språk använder de översatta standardtexterna. */
const RESTAURANT_SHIFT_TIPS: Partial<Record<Lang, { title: string; points: [string, string, string] }>> = {
  sv: {
    title: "Bra att veta inför passet",
    points: [
      "Checka in direkt när passet börjar.",
      "Checka ut när du går hem, så att du inte står kvar i personalliggaren efter passet.",
      "Ha ID-handlingar tillgängliga. Skatteverket gör oanmälda kontrollbesök på restauranger.",
    ],
  },
  en: {
    title: "Good to know before your shift",
    points: [
      "Check in as soon as your shift starts.",
      "Check out when you leave, so you are not still listed in the staff register after your shift.",
      "Keep your ID available. The Swedish Tax Agency makes unannounced inspections at restaurants.",
    ],
  },
};

function Checkin() {
  const search = Route.useSearch();
  const kiosk = isCheckinKiosk(search.kiosk);
  const navigate = Route.useNavigate();
  const appMode = useAppMode();
  const nativeApp = appMode.native && !kiosk;
  const callSwitchOffer = useServerFn(getAppWorksiteOffer);
  const callSwitch = useServerFn(switchAppWorksite);
  const [switchAttempt, setSwitchAttempt] = useState<{ key: string; id: string } | null>(null);
  const { token } = useParams({ from: "/checkin/$token" });
  const qc = useQueryClient();

  // Stämpelklockans nyckel: undefined = inte läst än, null = ingen nyckel på den här enheten.
  const [kioskKey, setKioskKey] = useState<string | null | undefined>(kiosk ? undefined : null);
  useEffect(() => {
    if (!kiosk) { setKioskKey(null); return; }
    const fromLink = search.k;
    try {
      if (fromLink) window.localStorage.setItem(`kiosk-key:${token}`, fromLink);
      setKioskKey(window.localStorage.getItem(`kiosk-key:${token}`));
      if (fromLink) void navigate({ to: ".", search: { kiosk: "1" }, replace: true });
    } catch {
      // Utan lagring ligger nyckeln kvar i adressen, så att surfplattan fortfarande känns igen.
      setKioskKey(fromLink ?? null);
    }
  }, [kiosk, search.k, token, navigate]);

  const [lang, setLang] = useState<Lang>("sv");
  useEffect(() => { setLang(detectLang()); }, []);
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("checkin-lang", lang);
    const isRtl = RTL_LANGS.includes(lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtl ? "rtl" : "ltr";
    // Sidan har egna språk (22 st). Automatisk översättning i webbläsaren
    // skriver om texterna och kan krascha vyn, så den stängs av här.
    document.documentElement.setAttribute("translate", "no");
    document.documentElement.classList.add("notranslate");
    return () => {
      document.documentElement.removeAttribute("translate");
      document.documentElement.classList.remove("notranslate");
    };
  }, [lang]);

  // Genvägen "Stämpla in/ut" på appikonen öppnar den senast använda incheckningssidan.
  useEffect(() => { rememberCheckinToken(token); }, [token]);

  const t = DICTS[lang];
  const w = workerDict(lang);
  const p = workerPagesDict(lang);
  // Swedish keeps the one-line look; longer translations may wrap instead of spilling out of the button.
  const pillClass = `w-full max-w-[260px] rounded-md!${lang === "sv" ? "" : " whitespace-normal!"}`;
  const isPizza = getSiteBrand() === "pizza";
  const isLoggen = getSiteBrand() === "personalloggen";
  const headerHidden = useHideOnScroll();

  const callDirectory = useServerFn(getCheckinDirectory);
  const callStatus = useServerFn(getMyCheckinStatus);
  const callRecord = useServerFn(recordCheckIn);
  const callRegister = useServerFn(selfRegisterEmployee);
  const callPlan = useServerFn(prepareSafetyPlan);
  const callCompletion = useServerFn(getWorkerCompletion);
  const [completion, setCompletion] = useState<{ employeeId: string; name: string; identityMissing: boolean; missing: string[] } | null>(null);
  const [pendingPlan, setPendingPlan] = useState<{ employeeId: string; filename: string; version: string } | null>(null);

  const { data: directory, isLoading, isError } = useQuery({
    queryKey: ["checkin-directory", token, kioskKey ?? ""],
    queryFn: () => callDirectory({ data: { token, ...(kioskKey ? { kioskKey } : {}) } }),
    retry: 1,
    enabled: kioskKey !== undefined,
  });
  const project = directory?.project;
  // Verksamhetens val: surfplatta, egen mobil eller båda. Servern gör samma kontroll vid sparandet.
  const block = project ? checkinBlock(project.checkin_method, { kiosk, paired: project.kiosk_paired }) : null;
  const employees = directory?.employees ?? [];
  const companies = directory?.companies ?? [];

  // Projektägaren som själv öppnar en pausad QR-länk får en direktväg till aktiveringen (endast Byggliggaren).
  const [viewerIsOwner, setViewerIsOwner] = useState(false);
  const pausedProjectId = project && !project.active && !isPizza && !isLoggen ? project.id : null;
  useEffect(() => {
    if (!pausedProjectId) return;
    let cancelled = false;
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;
      const { data } = await supabase.from("projects").select("owner_id").eq("id", pausedProjectId).maybeSingle();
      if (!cancelled && data?.owner_id === session.user.id) setViewerIsOwner(true);
    })().catch(() => {});
    return () => { cancelled = true; };
  }, [pausedProjectId]);

  const [locationNote, setLocationNote] = useState<string>("");

  // BAS-U och skyddsombud som checkat in når skyddsronden direkt, utan eget konto.
  const [canDoRound, setCanDoRound] = useState(false);

  const [employeeId, setEmployeeId] = useState<string>("");
  const [done, setDone] = useState<null | "in" | "out">(null);
  const [showTip, setShowTip] = useState(false);
  const [busy, setBusy] = useState(false);
  const [locationHelp, setLocationHelp] = useState<{ reason: PositionFailure; type: "in" | "out" } | null>(null);

  // Live clock shown in the header.
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const { data: myStatus } = useQuery({
    queryKey: ["checkin-my-status", employeeId, token],
    queryFn: () => callStatus({ data: { token, employeeId } }),
    enabled: !!employeeId && !!project,
    refetchInterval: 30000,
  });

  // Recensionsförfrågan för arbetare: 15 incheckningar eller 25 dagar.
  const callReview = useServerFn(getWorkerReviewEligibility);
  const callDocsAvailability = useServerFn(getWorkerDocumentsAvailability);
  const { data: docsAvailability } = useQuery({
    queryKey: ["checkin-docs-availability", employeeId, token, (myStatus as any)?.type],
    queryFn: () => callDocsAvailability({ data: { token, employeeId } }),
    enabled: !kiosk && !!employeeId && !!project,
  });

  const { data: reviewCheck } = useQuery({
    queryKey: ["checkin-review-eligibility", employeeId],
    queryFn: () => callReview({ data: { token, employeeId, site: getSiteBrand(), platform: readAppMode().native ? "app" : "web" } }),
    enabled: !kiosk && !!employeeId && !!project,

    staleTime: 60 * 60 * 1000,
    retry: false,
  });


  // Remember last user on this device, per project
  useEffect(() => {
    if (!project) return;
    try {
      const stored = window.localStorage.getItem(`checkin-default:${project.id}`);
      setEmployeeId(rememberedPerson(stored, employees.map((e) => e.id), kiosk));
    } catch { setEmployeeId(""); }
  }, [project?.id, kiosk]);

  // Self-registration state
  const [regOpen, setRegOpen] = useState(false);
  const [idScanOpen, setIdScanOpen] = useState(false);
  const [regName, setRegName] = useState("");
  const [regPnr, setRegPnr] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regRole, setRegRole] = useState("");
  const [regCompanyId, setRegCompanyId] = useState<string>("");
  const [regNewCompany, setRegNewCompany] = useState("");
  const [regOrgNr, setRegOrgNr] = useState("");
  const [regCard, setRegCard] = useState("");
  const [regBusy, setRegBusy] = useState(false);
  // Appskalet: uppgifterna kan sparas i telefonens krypterade nyckelförvar och fyllas i på nästa arbetsplats.
  // Restaurangbokens app sparar namn, personnummer och telefon men aldrig arbetsgivare – den hör till varje restaurang.
  const appProfile = nativeApp && !isPizza;
  const [profileStore, setProfileStore] = useState(false);
  const [regRemember, setRegRemember] = useState(true);
  const [regFromPhone, setRegFromPhone] = useState(false);
  useEffect(() => { setProfileStore(appProfile && workerProfileAvailable()); }, [appProfile]);
  useEffect(() => {
    if (!regOpen || !profileStore) return;
    let cancelled = false;
    void loadWorkerProfile().then((saved) => {
      if (cancelled || !saved) return;
      // Det personen redan hunnit skriva (eller ID-skanningen fyllt i) skrivs aldrig över.
      setRegName((v) => v || saved.name);
      setRegPnr((v) => v || saved.personalNumber);
      setRegPhone((v) => v || saved.phone);
      setRegRole((v) => v || saved.role);
      if (isLoggen) { setRegFromPhone(true); return; }
      const match = matchProfileCompany(saved, (directory?.companies ?? []) as Array<{ id: string; name: string }>);
      setRegCompanyId((v) => v || match || (saved.companyName ? "__new__" : ""));
      if (!match) { setRegNewCompany((v) => v || saved.companyName); setRegOrgNr((v) => v || saved.companyOrgNr); }
      setRegFromPhone(true);
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regOpen, profileStore]);

  function resetReg() {
    setRegName(""); setRegPnr(""); setRegPhone(""); setRegRole("");
    setRegCompanyId(""); setRegNewCompany(""); setRegOrgNr(""); setRegCard("");
    setRegFromPhone(false);
  }

  const cardRequired = (project as { card_number_required?: boolean } | undefined)?.card_number_required === true;

  async function submitRegistration() {
    if (!project) return;
    if (!regName.trim()) return alert(t.enterName);
    const usingNewCompany = regCompanyId === "__new__" || !regCompanyId;
    if (usingNewCompany && !regNewCompany.trim()) return alert(t.enterCompany);
    if (cardRequired && !regCard.trim()) return alert(w.enterCardNumber);
    setRegBusy(true);
    try {
      const res = await callRegister({
        data: {
          token,
          name: regName.trim(),
          personalNumber: regPnr.trim(),
          phone: regPhone.trim(),
          role: regRole.trim(),
          companyId: usingNewCompany ? undefined : regCompanyId,
          newCompanyName: usingNewCompany ? regNewCompany.trim() : undefined,
          newCompanyOrgNr: usingNewCompany ? regOrgNr.trim() : undefined,
          ...(cardRequired ? { cardNumber: regCard.trim() } : {}),
        },
      });
      await qc.invalidateQueries({ queryKey: ["checkin-directory", token] });
      if (profileStore) {
        if (regRemember) {
          const companyName = usingNewCompany ? regNewCompany.trim() : String((companies as Array<{ id: string; name: string }>).find((c) => c.id === regCompanyId)?.name ?? "");
          await saveWorkerProfile({ name: regName.trim(), personalNumber: regPnr.trim(), phone: regPhone.trim(), role: regRole.trim(), companyName, companyOrgNr: usingNewCompany ? regOrgNr.trim() : "" });
        } else await clearWorkerProfile();
      }
      setEmployeeId(res.employeeId);
      setRegOpen(false);
      resetReg();
    } catch (e: any) {
      alert(t.couldNotRegister);
    } finally {
      setRegBusy(false);
    }
  }

  // Auto-flush any queued check-ins whenever the browser is online again.
  useEffect(() => {
    installOfflineFlusher((payload) => callRecord({ data: payload }));
  }, [callRecord]);

  // Ask for / warm up the position as soon as the page is ready, so tapping
  // check in never has to wait for the GPS prompt.
  useEffect(() => {
    if (!project?.capture_location) return;
    let cancelled = false;
    (async () => {
      const state = await locationPermission();
      if (cancelled) return;
      if (state === "denied") {
        setLocationNote(t.locationDenied);
        return;
      }
      // Med platskrav väcks GPS:en redan nu, så den noggranna mätningen går fort vid knapptrycket.
      primeLocation((project as any).enforce_location === true);
    })();
    return () => { cancelled = true; };
  }, [project?.capture_location, t.locationDenied]);

  async function act(type: "in" | "out") {
    if (!employeeId || !project || busy || block) return;
    if (type === "in" && project.safety_plan_required) {
      setBusy(true);
      try {
        const plan = await callPlan({ data: { token, employeeId } });
        if (plan.required && !plan.accepted) {
          setPendingPlan({ employeeId, filename: plan.filename, version: plan.version });
          return;
        }
      } catch (err) {
        alert(lang === "sv" && err instanceof Error ? err.message : w.safetyPlanError);
        return;
      } finally { setBusy(false); }
    }

    // Dubbeltryck: meddela att personen redan är in-/utcheckad i stället
    // för att registrera en verkningslös stämpling.
    // En incheckning äldre än 16 h (glömd hemgång) spärrar inte ett nytt pass.
    const staleIn = type === "in" && myStatus?.ts && Date.now() - Date.parse(myStatus.ts) > 16 * 3_600_000;
    if (myStatus?.type === type && !staleIn) {
      alert(type === "in" ? t.alreadyIn : t.alreadyOut);
      return;
    }

    // Platsbegränsning: kontrollera avståndet innan något registreras.
    let enforced: Pos | null = null;
    if ((project as any).enforce_location) {
      const radius = project.location_radius_meters || 500;
      const km = radius >= 1000 ? `${radius / 1000} km` : `${radius} m`;
      setBusy(true);
      const site = project.address_lat && project.address_lng ? { lat: project.address_lat, lng: project.address_lng } : null;
      // Nymätt position med bästa precision; klart direkt när den säkert ligger innanför.
      let reason: PositionFailure = "unavailable";
      enforced = await getPrecisePosition(site ? (p) => surelyWithinRadius(haversineMeters(p.lat, p.lng, site.lat, site.lng), radius, p.accuracy) : undefined, (failure) => { reason = failure; });
      setBusy(false);
      if (!enforced) {
        setLocationHelp({ reason, type });
        return;
      }
      if (project.address_lat && project.address_lng) {
        const distance = haversineMeters(enforced.lat, enforced.lng, project.address_lat, project.address_lng);
        if (!withinLocationRadius(distance, radius, enforced.accuracy)) {
          alert(fillWorkerText(w.tooFar, { m: Math.round(distance), km }));
          return;
        }
      }
    }

    // Bekräftelsen (grön bock) tänds först när sparningen är bekräftad
    // av servern – aldrig i förväg.
    const ts = new Date().toISOString();
    setBusy(true);
    try {
      if (!kiosk) window.localStorage.setItem(`checkin-default:${project.id}`, employeeId);
    } catch { /* ignore */ }

    try {
      let location: Pos | null = enforced;
      if (!location && project.capture_location) {
        location = await readLocation();
        setLocationNote(location ? "" : t.locationDenied);
      }
      const stampSource = kiosk ? { kiosk: true, ...(kioskKey ? { kioskKey } : {}) } : {};
      const payload = {
        token, employeeId, type, ts,
        lat: location?.lat, lng: location?.lng, accuracy: location?.accuracy,
        ...stampSource,
      };
      const previous = nativeApp && !isPizza && !isLoggen ? readAppWorksite() : null;
      let switched = false;
      if (type === "in" && previous && previous.projectId !== project.id) {
        const key = `${previous.token}:${token}:${employeeId}`;
        const retry = switchAttempt?.key === key ? switchAttempt : null;
        const offer = retry ? null : await callSwitchOffer({ data: { sourceToken: previous.token, token, employeeId } });
        if (offer || retry) {
          if (offer && !(await askConfirm({ title: w.switchTitle, description: fillWorkerText(w.switchBody, { from: offer.sourceName, to: offer.targetName }), confirmLabel: w.switchConfirm, cancelLabel: t.cancel }))) return;
          const operationId = retry?.id ?? randomUuid();
          setSwitchAttempt({ key, id: operationId });
          await callSwitch({ data: { sourceToken: previous.token, token, employeeId, operationId, ...(location ? location : {}) } });
          switched = true;
          setSwitchAttempt(null);
        }
      }
      const result = switched ? "sent" as const : type === "in" && project.safety_plan_required
        ? await callRecord({ data: payload }).then(() => "sent" as const)
        : await sendOrQueueCheckin(
        (payload) => callRecord({ data: payload }),
        {
          token,
          employeeId,
          type,
          ts,
          lat: location?.lat,
          lng: location?.lng,
          accuracy: location?.accuracy,
          ...stampSource,
        },
      );
      void qc.invalidateQueries({ queryKey: ["checkin-my-status", employeeId, token] });
      if (result === "queued") {
        const pending = getQueueSize();
        alert(fillWorkerText(type === "in" ? w.offlineIn : w.offlineOut, { n: pending }));
        if (kiosk) setEmployeeId("");
      } else {
        // Servern har bekräftat sparningen – först nu visar vi bocken.
        if (nativeApp && !isPizza && !isLoggen) {
          if (type === "in") rememberAppWorksite({ token, projectId: project.id, employeeId });
          else if (readAppWorksite()?.employeeId === employeeId) rememberAppWorksite(null);
          // Utcheckad: telefonens påminnelse tas bort direkt, så den aldrig visas för den som redan gått.
          if (type === "out") void cancelCheckoutNotification(project.id);
        }
        setDone(type);
        haptic(type);
        // Diskret tips endast vid utcheckning i egen mobil på Byggliggaren – aldrig på gemensam dator.
        const tip = !kiosk && type === "out" && !nativeApp && !isPizza && !isLoggen && isPersonalPhone();
        setShowTip(tip);
        setTimeout(() => { setDone(null); setShowTip(false); if (kiosk) setEmployeeId(""); }, kiosk ? KIOSK_CONFIRMATION_MS : tip || (type === "in" && canDoRound) ? 8000 : 2500);
        if (!kiosk && type === "in" && !isPizza && !isLoggen) {
          try {
            const info = await callCompletion({ data: { token, employeeId } });
            if (info.missing.length && !info.pending) setCompletion({ ...info, employeeId });
          } catch { /* Completion is optional; never undo a saved attendance event. */ }
        }
      }
    } catch (e: any) {
      alert(w.couldNotSave);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!kiosk || busy || regBusy || pendingPlan) return;
    let timer: ReturnType<typeof setTimeout>;
    const restart = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { setEmployeeId(""); setDone(null); setCompletion(null); setRegOpen(false); setIdScanOpen(false); resetReg(); }, KIOSK_IDLE_MS);
    };
    restart();
    window.addEventListener("pointerdown", restart);
    window.addEventListener("keydown", restart);
    return () => { clearTimeout(timer); window.removeEventListener("pointerdown", restart); window.removeEventListener("keydown", restart); };
  }, [kiosk, busy, regBusy, pendingPlan]);

  // Appskalet: tryck på "Checka ut" i telefonens notis öppnar sidan och gör utcheckningen direkt.
  const [intentTick, setIntentTick] = useState(0);
  useEffect(() => {
    const onIntent = () => setIntentTick((n) => n + 1);
    window.addEventListener(CHECKOUT_INTENT_EVENT, onIntent);
    return () => window.removeEventListener(CHECKOUT_INTENT_EVENT, onIntent);
  }, []);
  useEffect(() => {
    if (!nativeApp || !project?.active || !employeeId || !myStatus || busy) return;
    if (!takeCheckoutIntent(token, employeeId, Date.now())) return;
    if (myStatus.type !== "in") { alert(t.alreadyOut); return; }
    void act("out");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nativeApp, project?.id, project?.active, employeeId, myStatus?.type, myStatus?.ts, intentTick]);

  const selectedRole = employees.find((e: any) => e.id === employeeId)?.role as string | undefined;
  const roundRole = splitRole(selectedRole).tags.some((tag) => tag === "BAS-U" || tag === "Skyddsombud");
  const showRound = Boolean(project?.safety_round_enabled) && roundRole && !isPizza && !isLoggen;
  useEffect(() => { setCanDoRound(showRound); }, [showRound]);

  const LangPicker = (
    <Select value={lang} onValueChange={(v) => setLang(v as Lang)}>
      <SelectTrigger aria-label="Språk / Language" title={LANGUAGES.find((l) => l.code === lang)?.label} className="h-11 w-[76px] shrink-0 gap-1 rounded-md border-0 bg-transparent px-2 text-xs shadow-none">
        <Languages className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="font-medium uppercase">{lang}</span>
      </SelectTrigger>
      <SelectContent align="end" className="checkin-controls rounded-md">
        {LANGUAGES.map((l) => (
          <SelectItem key={l.code} value={l.code}>
            <span className="mr-2">{l.flag}</span>{l.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  if (isLoading || kioskKey === undefined) {
    return <div className="min-h-screen flex items-center justify-center text-muted-foreground">{t.loading}</div>;
  }
  if (isError || !project) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="text-center">
          <h1 className="text-xl font-semibold">{t.invalidQr}</h1>
          <p className="text-muted-foreground mt-1">{t.projectNotFound}</p>
        </div>
      </div>
    );
  }
  if (!project.active) {
    const ownerContact = (project as any).ownerContact as string | null | undefined;
    const ownerCta = OWNER_ACTIVATE[lang];
    return (
      <div className={`min-h-screen flex flex-col ${isLoggen ? "theme-loggen restaurant-checkin bg-background text-foreground" : "bg-white text-neutral-900"}`}>
        <div className="flex justify-end p-2">{LangPicker}</div>
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center max-w-sm">
            <img
              src={isLoggen ? loggenIcon.url : isPizza ? pizzaLogo : logo}
              alt={isLoggen ? "restaurangboken.se" : isPizza ? "Pizzaregistret" : "Byggliggaren"}
              className="h-16 w-auto mx-auto mb-4 object-contain"
            />
            <h1 className="text-xl font-semibold">{t.notActiveTitle}</h1>
            <p className={`mt-2 text-sm ${isLoggen ? "text-muted-foreground" : "text-neutral-600"}`}>{t.notActiveBody(project.name)}</p>
            {ownerContact && (
              <p className="mt-3 text-sm font-medium">{t.notActiveContact(ownerContact)}</p>
            )}
            {viewerIsOwner && (nativeApp ? <p className="mt-5 text-sm text-muted-foreground">{appWebManagedText(getSiteBrand())}</p> : (
              <div className="mt-5 rounded-md border border-primary/30 bg-primary/5 p-4">
                <p className="text-sm">{ownerCta.body}</p>
                <Button asChild className="mt-3 w-full">
                  <Link to="/projects/$id" params={{ id: project.id }} search={{ activate: "1" }}>{ownerCta.button}</Link>
                </Button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className={`${isLoggen ? "theme-loggen restaurant-checkin " : ""}min-h-screen flex items-center justify-center p-6 bg-background text-foreground`}>
        <div className="text-center">
          <CheckCircle2 className="h-20 w-20 text-success mx-auto mb-4" strokeWidth={2} />
          <h1 className="text-3xl font-semibold">{t.registered}</h1>
          <p className="text-muted-foreground mt-2">{done === "in" ? t.checkedIn : t.checkedOut}</p>
          {!kiosk && done === "in" && canDoRound && (
            <Button asChild className="mt-8 h-12 w-full max-w-xs gap-2 text-base">
              <Link to="/rond/$token" params={{ token }}><ClipboardCheck className="h-5 w-5" />{w.startRound}</Link>
            </Button>
          )}
          {showTip && (
            <div className="mt-8 max-w-xs mx-auto rounded-md border border-border p-4 text-sm">
              <p className="font-medium">{w.thanks}</p>
              <p className="text-muted-foreground mt-1">
                {w.ownSites}
              </p>
              <a
                href="/?utm_source=checkout&utm_medium=worker"
                target="_blank"
                rel="noopener"
                className="mt-3 flex items-center justify-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/70"
              >
                <img src={logo} alt="" aria-hidden className="h-4 w-auto rounded-sm opacity-60 grayscale" />
                <span>byggliggaren.com</span>
              </a>
              <button type="button" className="mt-2 text-xs text-muted-foreground underline" onClick={() => { setDone(null); setShowTip(false); }}>
                {w.done}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`${isLoggen ? "theme-loggen restaurant-checkin " : ""}checkin-controls min-h-screen flex flex-col bg-background text-foreground`}>
      {kiosk && <KioskControls lang={lang} />}
      <header className={`${isLoggen ? "restaurant-checkin-header px-4 py-2" : "border-b border-border px-4 py-2"}${isPizza ? "" : ` sticky top-[var(--app-safe-top,0px)] z-30 transition-[translate] duration-200${isLoggen ? "" : " bg-background"}${headerHidden ? " -translate-y-full" : ""}`}`}>
        <div className="mx-auto w-full max-w-md">
        <div className="flex min-h-11 items-center justify-between gap-2">
          {isLoggen ? (
            <img src={restaurantWordmark.url} alt="Restaurangboken" width={1823} height={258} className="restaurant-checkin-wordmark" />
          ) : isPizza ? (
            <span className="flex items-center gap-2">
              <img src={pizzaLogo} alt="Pizzaregistret" className="h-7 w-7 rounded-md" />
              <span className="text-xs font-semibold leading-tight text-[#1f4a36]">Personalliggaren för Pizzerior</span>
            </span>
          ) : (
            <img src={logo} alt="Byggliggaren" className="h-7 w-auto max-w-[45%] object-contain rounded-md" />
          )}
          <div className="flex shrink-0 items-center gap-1">
            {now && (
              <div className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold tabular-nums ${isLoggen ? "restaurant-checkin-chip" : "bg-muted/60 text-foreground"}`}>
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
                </span>
                {now.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Stockholm" })}
              </div>
            )}
            {LangPicker}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-9 w-9" aria-label={w.moreOptions}><MoreVertical className="h-4 w-4" /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="checkin-controls rounded-md">
                <DropdownMenuItem onSelect={() => setIdScanOpen(true)}><ScanLine className="h-4 w-4 mr-2" />{idScanDict(lang).title}</DropdownMenuItem>
                {!isPizza && !isLoggen && employeeId && <DropdownMenuItem onSelect={async () => {
                  try {
                    const info = await callCompletion({ data: { token, employeeId } });
                    if (info.pending) return alert(w.completionPending);
                    if (!info.missing.length) return alert(w.completionDone);
                    setCompletion({ ...info, employeeId });
                  } catch { alert(w.checkInFirst); }
                }}>{w.completeDetails}</DropdownMenuItem>}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        {!isLoggen && (
          <div className="text-center pb-1">
            <div className="text-muted-foreground text-xs">
              {t.staffLog}
            </div>
            <h1 className="text-base font-semibold leading-snug tracking-normal mt-1 break-words">{project.name}</h1>
            {project.address && <p className="mt-0.5 text-xs leading-normal text-muted-foreground break-words">{project.address}</p>}
          </div>
        )}
        </div>
      </header>

      <main className="flex-1 flex flex-col p-4 max-w-md mx-auto w-full">
        {!kiosk && isLoggen && <QrScanButton
          className="mb-4 h-11! rounded-md! border border-border bg-card! text-primary! shadow-none! hover:bg-muted!"
          label={PERSONAL_CHECKIN_TEXT[lang].scan}
          dialogTitle={LOGIN_DICTS[lang].scanDialogTitle}
          aimHint={LOGIN_DICTS[lang].scanAimHint}
          cameraError={LOGIN_DICTS[lang].scanCameraError}
          lang={lang}
        />}
        {isLoggen && (
          <section className="restaurant-checkin-venue mb-5 rounded-lg border border-border bg-card px-4 py-3 text-center">
            <p className="restaurant-checkin-eyebrow">{t.staffLog}</p>
            <h1 className="mt-1 text-lg font-bold leading-snug tracking-normal break-words">{project.name}</h1>
            {project.address && (
              <p className="mt-1 flex items-center justify-center gap-1 text-xs leading-normal text-muted-foreground break-words">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{project.address}</span>
              </p>
            )}
          </section>
        )}
        <div className="mb-4">
          <CheckinPersonPicker key={token} employees={employees} value={employeeId} onChange={setEmployeeId}
            personal={nativeApp && !isPizza} restaurant={isLoggen} lang={lang} />
          <Button variant={isLoggen ? "outline" : "link"}
            type="button"
            onClick={() => setRegOpen(true)}
            className={isLoggen
              ? "restaurant-checkin-register mt-3 h-11 w-full justify-center gap-2 whitespace-normal bg-card text-sm font-medium"
              : "mt-3 h-auto justify-start gap-1.5 whitespace-normal p-0 text-left text-sm"}
          >
            <UserPlus className="h-4 w-4" /> {t.notInList}
          </Button>
          {employeeId && (
            <div className="mt-3">
              {myStatus?.type === "in" ? (
                <div className="flex items-center gap-2 rounded-md border border-success/30 bg-success/10 px-3 py-2 text-sm text-success-foreground">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  <span className="font-medium text-foreground">{t.checkedIn}</span>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {new Date(myStatus.ts).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Stockholm" })}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">
                  <LogOut className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">{t.checkedOut}</span>
                  {myStatus?.ts && (
                    <span className="ml-auto text-xs text-muted-foreground">
                      {new Date(myStatus.ts).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Stockholm" })}
                    </span>
                  )}
                </div>
              )}
              {!kiosk && project?.active && (
                nativeApp
                  ? <AppCheckoutReminder token={token} projectId={project.id} projectName={project.name} employeeId={employeeId} lang={lang}
                      checkedIn={myStatus?.type === "in"} checkedInAt={myStatus?.type === "in" ? myStatus.ts : null} />
                  : <CheckoutReminderOffer token={token} projectId={project.id} employeeId={employeeId} lang={lang} checkedIn={myStatus?.type === "in"} />
              )}
            </div>
          )}
        </div>

        <IdScanDialog open={idScanOpen} onOpenChange={setIdScanOpen} className="checkin-controls" lang={lang}
          onResult={(r) => { if (r.name) setRegName(r.name); if (r.personalNumber) setRegPnr(r.personalNumber); setRegOpen(true); }} />
        {completion && <WorkerCompletionDialog key={completion.employeeId} token={token} employeeId={completion.employeeId} info={completion} lang={lang} onClose={() => setCompletion(null)} />}
        {pendingPlan && <SafetyPlanGate key={`${pendingPlan.employeeId}:${pendingPlan.version}`} token={token}
          employeeId={pendingPlan.employeeId} employeeName={employees.find((e) => e.id === pendingPlan.employeeId)?.name || ""}
          version={pendingPlan.version} filename={pendingPlan.filename} lang={lang} onClose={() => setPendingPlan(null)}
          onAccepted={() => { setPendingPlan(null); void act("in"); }} />}
        <Dialog open={regOpen} onOpenChange={(o) => { setRegOpen(o); if (!o) resetReg(); }}>
          <FormDialogContent className="checkin-controls rounded-md max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{t.register}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <Button type="button" variant="outline" className="w-full gap-2" onClick={() => setIdScanOpen(true)}>
                <ScanLine className="h-4 w-4" /> {idScanDict(lang).title}
              </Button>
              <div>
                <label className="block text-sm font-medium mb-1">{t.company}</label>
                <Select value={regCompanyId} onValueChange={setRegCompanyId}>
                  <SelectTrigger><SelectValue placeholder={t.selectCompany} /></SelectTrigger>
                  <SelectContent className="checkin-controls rounded-md">
                    {companies?.map((c: any) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                    <SelectItem value="__new__">{t.addNewCompany}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {regCompanyId === "__new__" && (
                <div className="space-y-3 border-l-2 border-border pl-3">
                  <div>
                    <label className="block text-sm font-medium mb-1">{t.companyName}</label>
                    <Input value={regNewCompany} onChange={(e) => setRegNewCompany(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">{t.orgNumber}</label>
                    <Input value={regOrgNr} onChange={(e) => setRegOrgNr(e.target.value)} />
                  </div>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-1">{t.name}</label>
                <Input value={regName} onChange={(e) => setRegName(e.target.value)} autoComplete="name" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t.personalNumber}</label>
                <Input value={regPnr} onChange={(e) => setRegPnr(e.target.value)} inputMode="numeric" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t.phone}</label>
                <Input value={regPhone} onChange={(e) => setRegPhone(e.target.value)} inputMode="tel" autoComplete="tel" />
                {(project as any).phonebook_enabled && (
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {w.phonebookConsent}
                  </p>
                )}

              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t.role}</label>
                <Input value={regRole} onChange={(e) => setRegRole(e.target.value)} placeholder={t.rolePlaceholder} />
              </div>
              {cardRequired && (
                <div>
                  <label htmlFor="reg-card-number" className="block text-sm font-medium mb-1">{w.cardNumber} *</label>
                  <Input id="reg-card-number" value={regCard} onChange={(e) => setRegCard(e.target.value)} maxLength={40} autoComplete="off" required />
                </div>
              )}
              {profileStore && (
                <div className="space-y-1.5 rounded-md border border-border bg-muted/40 p-3 text-sm">
                  <label className="flex items-start gap-2">
                    <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0" checked={regRemember} onChange={(e) => setRegRemember(e.target.checked)} />
                    <span>{w.saveOnPhone}</span>
                  </label>
                  {regFromPhone && (
                    <p className="text-xs text-muted-foreground">
                      {w.filledFromPhone}{" "}
                      <button type="button" className="underline" onClick={() => { void clearWorkerProfile(); resetReg(); }}>
                        {w.forgetDetails}
                      </button>
                    </p>
                  )}
                </div>
              )}
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => { setRegOpen(false); resetReg(); }}>{t.cancel}</Button>
              <Button onClick={submitRegistration} disabled={regBusy}>
                {regBusy ? t.saving : t.save}
              </Button>
            </DialogFooter>
          </FormDialogContent>
        </Dialog>

        {project.capture_location && !locationNote && (
          <div className="mb-3 flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            {t.locationNote}
          </div>
        )}
        {locationNote && (
          <div className="mb-3 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            {locationNote}
          </div>
        )}

        {block ? (
          <p role="status" className="mt-2 rounded-md border border-border bg-muted/40 px-4 py-4 text-center text-sm font-medium leading-snug">
            {block === "tablet_only" ? w.stampOnTablet : w.stampOnPhone}
          </p>
        ) : <div className="grid grid-cols-1 gap-4 pt-2">
          <Button variant="ghost"
            type="button"
            disabled={!employeeId || busy}
            onClick={() => act("in")}
            className={`checkin-action checkin-action-in h-20 w-full gap-3 rounded-md text-xl ${isLoggen ? "font-bold" : "font-black"} tracking-normal [&_svg]:size-7 disabled:pointer-events-auto`}
          >
            <LogIn className="h-7 w-7" strokeWidth={isLoggen ? 2.5 : 3} />
            {t.checkIn}
          </Button>
          <Button variant="ghost"
            type="button"
            disabled={!employeeId || busy}
            onClick={() => act("out")}
            className={`checkin-action checkin-action-out h-20 w-full gap-3 rounded-md text-xl ${isLoggen ? "font-bold" : "font-black"} tracking-normal [&_svg]:size-7 disabled:pointer-events-auto`}
          >
            <LogOut className="h-7 w-7" strokeWidth={isLoggen ? 2.5 : 3} />
            {t.checkOut}
          </Button>
        </div>}

        {isLoggen ? (() => {
          const tips = RESTAURANT_SHIFT_TIPS[lang];
          const points = tips?.points ?? [t.whyPoints[0], t.whyPoints[1], t.idReminder];
          const icons = [Clock, DoorOpen, IdCard];
          return (
            <section className="mt-8 rounded-lg border border-border bg-card p-4">
              <h2 className="text-base font-semibold mb-3">{tips?.title ?? t.whyTitle}</h2>
              <ul className="space-y-3">
                {points.map((text, i) => {
                  const Icon = icons[i];
                  return (
                    <li key={i} className="flex items-start gap-3 text-sm">
                      <span className="restaurant-checkin-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-md" aria-hidden="true">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="pt-1.5 leading-snug text-muted-foreground">{text}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })() : (
          <section className="mt-8 rounded-md border border-border bg-muted/40 p-4">
            <h2 className="text-sm font-semibold mb-2">{t.whyTitle}</h2>
            <ul className="text-sm text-muted-foreground space-y-1.5 list-disc pl-5">
              <li>{t.whyPoints[0]}</li>
              <li>{t.whyPoints[1]}</li>
              <li>{t.idReminder}</li>
            </ul>
          </section>
        )}

        {!kiosk && <div className="mt-6 flex flex-col items-center gap-2">
          {isPizza && <InstallAppButton variant="ghost" label={w.useApp} className="w-full max-w-[260px] justify-center rounded-md!" />}
          {showRound && myStatus?.type === "in" && (
            <Button asChild variant="ghost" className="w-full max-w-[260px] justify-center gap-2 border border-border">
              <Link to="/rond/$token" params={{ token }}><ClipboardCheck className="h-4 w-4" />{w.startRound}</Link>
            </Button>
          )}
          {(project as any).selfcheck_enabled && myStatus?.type === "in" && (
            <Button
              variant="ghost"
              className="w-full max-w-[260px] justify-center gap-2 border border-border"
              onClick={() => { window.location.href = `/egenkontroll/${token}`; }}
            >
              <ClipboardCheck className="h-4 w-4" /> Egenkontroll
            </Button>
          )}
          {(project as any).phonebook_enabled && myStatus?.type === "in" && (
            <Button
              variant="ghost"
              className="w-full max-w-[260px] justify-center gap-2 border border-border"
              onClick={() => { window.location.href = `/telefonbok/${token}`; }}
            >
              <BookUser className="h-4 w-4" /> {p.phonebook}
            </Button>
          )}
          {docsAvailability?.show && (
            <Button
              variant="ghost"
              className="w-full max-w-[260px] justify-center gap-2 border border-border"
              onClick={() => { window.location.href = `/dokument/${token}?e=${employeeId}`; }}
            >
              <FileText className="h-4 w-4" /> {w.docs}
            </Button>
          )}

          {!isPizza && !isLoggen && <QrScanButton pill
            className={pillClass}
            label={PERSONAL_CHECKIN_TEXT[lang].scan}
            dialogTitle={LOGIN_DICTS[lang].scanDialogTitle}
            aimHint={LOGIN_DICTS[lang].scanAimHint}
            cameraError={LOGIN_DICTS[lang].scanCameraError}
            lang={lang}
          />}
          {!nativeApp && !isPizza && !isLoggen && <RecommendButton variant="ghost" label={p.recommend} lang={lang} className={pillClass} />}
        </div>



        }
        {!kiosk && <StandaloneCloseButton label={w.closeView} />}
        {!isPizza && appMode.ready && !appMode.native && (
          <div className="app-web-only mt-6 flex justify-center" data-testid="checkin-store-badges">
            <StoreBadges links={isLoggen ? RESTAURANGBOKEN_STORE_LINKS : BYGGLIGGAREN_STORE_LINKS} />
          </div>
        )}
      </main>

      <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 py-4 text-center text-xs text-muted-foreground">
        {!isPizza && !isLoggen && <Link to="/kontrollbesok/$token" params={{ token }} className="hover:text-foreground hover:underline">Skatteverket / Kontrollbesök</Link>}
        <Link to="/gdpr" className="hover:text-foreground hover:underline">{t.gdpr}</Link>
      </footer>

      <LocationHelpDialog reason={locationHelp?.reason ?? null} lang={lang} restaurant={isLoggen}
        onClose={() => setLocationHelp(null)}
        onRetry={() => { if (!locationHelp) return; const type = locationHelp.type; setLocationHelp(null); void act(type); }} />
      <ReviewPrompt
        eligible={!!reviewCheck?.eligible && !nativeApp && !kiosk}
        storageKey={`review-prompt:worker:${employeeId}`}
        laterDays={reviewCheck?.laterDays}
        optoutDays={reviewCheck?.optoutDays}
        optoutLabel={w.notInterested}
        closeLabel={w.close}
        title={fillWorkerText(w.happy, { brand: isPizza ? "Pizzaregistret" : "Byggliggaren" })}
        body={
          w.reviewBody
        }
        ctaLabel={w.reviewCta}
        laterLabel={w.later}
      />
    </div>
  );
}



function StandaloneCloseButton({ label }: { label: string }) {
  const [isStandalone, setIsStandalone] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(display-mode: standalone)");
    const check = () =>
      setIsStandalone(mq.matches || (window.navigator as any).standalone === true);
    check();
    mq.addEventListener?.("change", check);
    return () => mq.removeEventListener?.("change", check);
  }, []);
  if (!isStandalone) return null;
  return (
    <div className="mt-6 flex justify-center">
      <Button
        variant="outline"
        onClick={() => { window.location.href = "/login"; }}
        className="gap-2"
      >
        <X className="h-4 w-4" /> {label}
      </Button>
    </div>
  );
}
