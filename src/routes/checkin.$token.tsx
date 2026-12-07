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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { LogIn, LogOut, CheckCircle2, UserPlus, Languages, X, MapPin, BookUser, ClipboardCheck, FileText, Clock, DoorOpen, IdCard } from "lucide-react";
import { DICTS, LANGUAGES, OWNER_ACTIVATE, RTL_LANGS, detectLang, type Lang } from "@/lib/checkin-i18n";
import { supabase } from "@/integrations/supabase/client";
import { InstallAppButton } from "@/components/InstallAppButton";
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
import { APP_WEB_MANAGED_TEXT, useAppMode } from "@/lib/app-mode";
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
  component: Checkin,
});


type Pos = { lat: number; lng: number; accuracy: number };

// Cache the last known position so the check-in button never has to wait for GPS.
let cachedPos: { pos: Pos; at: number } | null = null;

function getPosition(timeout: number, maximumAge: number): Promise<Pos | null> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      resolve(null);
      return;
    }
    let settled = false;
    const finish = (p: Pos | null) => {
      if (settled) return;
      settled = true;
      resolve(p);
    };
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        };
        cachedPos = { pos: p, at: Date.now() };
        finish(p);
      },
      () => finish(null),
      { enableHighAccuracy: false, timeout, maximumAge },
    );
    // Hard cap so a hanging GPS request never blocks the UI.
    setTimeout(() => finish(null), timeout + 200);
  });
}

// Warm up the position in the background (no UI blocking).
function primeLocation() {
  void getPosition(15000, 60000);
}

// Fast read used at the moment of check-in: prefer a fresh cached fix.
async function readLocation(): Promise<Pos | null> {
  if (cachedPos && Date.now() - cachedPos.at < 5 * 60 * 1000) return cachedPos.pos;
  return getPosition(2500, 5 * 60 * 1000);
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
  const nativeApp = useAppMode().native;
  const callSwitchOffer = useServerFn(getAppWorksiteOffer);
  const callSwitch = useServerFn(switchAppWorksite);
  const [switchAttempt, setSwitchAttempt] = useState<{ key: string; id: string } | null>(null);
  const { token } = useParams({ from: "/checkin/$token" });
  const qc = useQueryClient();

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
    queryKey: ["checkin-directory", token],
    queryFn: () => callDirectory({ data: { token } }),
    retry: 1,
  });
  const project = directory?.project;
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
    enabled: !!employeeId && !!project,
  });

  const { data: reviewCheck } = useQuery({
    queryKey: ["checkin-review-eligibility", employeeId],
    queryFn: () => callReview({ data: { token, employeeId, site: getSiteBrand() } }),
    enabled: !!employeeId && !!project,

    staleTime: 60 * 60 * 1000,
    retry: false,
  });


  // Remember last user on this device, per project
  useEffect(() => {
    if (!project) return;
    const stored = window.localStorage.getItem(`checkin-default:${project.id}`);
    if (stored) setEmployeeId(stored);
  }, [project?.id]);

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
  const [regBusy, setRegBusy] = useState(false);
  // Appskalet: uppgifterna kan sparas i telefonens krypterade nyckelförvar och fyllas i på nästa arbetsplats.
  const appProfile = nativeApp && !isPizza && !isLoggen;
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
    setRegCompanyId(""); setRegNewCompany(""); setRegOrgNr("");
    setRegFromPhone(false);
  }

  async function submitRegistration() {
    if (!project) return;
    if (!regName.trim()) return alert(t.enterName);
    const usingNewCompany = regCompanyId === "__new__" || !regCompanyId;
    if (usingNewCompany && !regNewCompany.trim()) return alert(t.enterCompany);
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
      alert(e?.message ?? t.couldNotRegister);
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
      primeLocation();
    })();
    return () => { cancelled = true; };
  }, [project?.capture_location, t.locationDenied]);

  async function act(type: "in" | "out") {
    if (!employeeId || !project || busy) return;
    if (type === "in" && project.safety_plan_required) {
      setBusy(true);
      try {
        const plan = await callPlan({ data: { token, employeeId } });
        if (plan.required && !plan.accepted) {
          setPendingPlan({ employeeId, filename: plan.filename, version: plan.version });
          return;
        }
      } catch (err) {
        alert(err instanceof Error ? err.message : "Kunde inte kontrollera arbetsmiljöplanen. Anslut till internet och försök igen.");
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
      enforced = await getPosition(12000, 60000);
      setBusy(false);
      if (!enforced) {
        alert(
          lang === "sv"
            ? `Det här projektet har platsbegränsning. Vi kunde inte läsa din position – tillåt platsåtkomst i webbläsaren och försök igen.`
            : `This site has a location restriction. We could not read your position – allow location access and try again.`,
        );
        return;
      }
      if (project.address_lat && project.address_lng) {
        const distance = haversineMeters(enforced.lat, enforced.lng, project.address_lat, project.address_lng);
        if (distance > radius) {
          alert(
            lang === "sv"
              ? `Du är för långt från arbetsplatsen (ca ${Math.round(distance)} meter). In- och utcheckning kan bara göras inom ${km} från arbetsplatsen.`
              : `You are too far from the site (about ${Math.round(distance)} metres). Check-in and check-out are only allowed within ${km} of the site.`,
          );
          return;
        }
      }
    }

    // Bekräftelsen (grön bock) tänds först när sparningen är bekräftad
    // av servern – aldrig i förväg.
    const ts = new Date().toISOString();
    setBusy(true);
    try {
      window.localStorage.setItem(`checkin-default:${project.id}`, employeeId);
    } catch { /* ignore */ }

    try {
      let location: Pos | null = enforced;
      if (!location && project.capture_location) {
        location = await readLocation();
        setLocationNote(location ? "" : t.locationDenied);
      }
      const payload = {
        token, employeeId, type, ts,
        lat: location?.lat, lng: location?.lng, accuracy: location?.accuracy,
      };
      const previous = nativeApp && !isPizza && !isLoggen ? readAppWorksite() : null;
      let switched = false;
      if (type === "in" && previous && previous.projectId !== project.id) {
        const key = `${previous.token}:${token}:${employeeId}`;
        const retry = switchAttempt?.key === key ? switchAttempt : null;
        const offer = retry ? null : await callSwitchOffer({ data: { sourceToken: previous.token, token, employeeId } });
        if (offer || retry) {
          if (offer && !(await askConfirm({ title: "Byt arbetsplats?", description: `Checka ut från ${offer.sourceName} och checka in på ${offer.targetName} vid samma tidpunkt?`, confirmLabel: "Byt arbetsplats", cancelLabel: "Avbryt" }))) return;
          const operationId = retry?.id ?? crypto.randomUUID();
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
        },
      );
      void qc.invalidateQueries({ queryKey: ["checkin-my-status", employeeId, token] });
      if (result === "queued") {
        const pending = getQueueSize();
        alert(
          lang === "sv"
            ? `Du är offline. ${type === "in" ? "Incheckning" : "Utcheckning"} sparad och skickas när nätet är tillbaka (${pending} i kö).`
            : `You are offline. ${type === "in" ? "Check-in" : "Check-out"} saved and will sync when you're back online (${pending} pending).`,
        );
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
        const tip = type === "out" && !nativeApp && !isPizza && !isLoggen && isPersonalPhone();
        setShowTip(tip);
        setTimeout(() => { setDone(null); setShowTip(false); }, tip || (type === "in" && canDoRound) ? 8000 : 2500);
        if (type === "in" && !isPizza && !isLoggen) {
          try {
            const info = await callCompletion({ data: { token, employeeId } });
            if (info.missing.length && !info.pending) setCompletion({ ...info, employeeId });
          } catch { /* Completion is optional; never undo a saved attendance event. */ }
        }
      }
    } catch (e: any) {
      alert(e?.message ?? "Fel");
    } finally {
      setBusy(false);
    }
  }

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

  if (isLoading) {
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
            {viewerIsOwner && (nativeApp ? <p className="mt-5 text-sm text-muted-foreground">{APP_WEB_MANAGED_TEXT}</p> : (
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
          {done === "in" && canDoRound && (
            <Button asChild className="mt-8 h-12 w-full max-w-xs gap-2 text-base">
              <Link to="/rond/$token" params={{ token }}><ClipboardCheck className="h-5 w-5" />{lang === "sv" ? "Starta skyddsrond" : "Start safety round"}</Link>
            </Button>
          )}
          {showTip && (
            <div className="mt-8 max-w-xs mx-auto rounded-md border border-border p-4 text-sm">
              <p className="font-medium">{lang === "sv" ? "Tack för idag!" : "Thanks for today!"}</p>
              <p className="text-muted-foreground mt-1">
                {lang === "sv" ? "Kör du eller din firma egna byggen? Skapa en egen QR-kod för personalliggaren på byggliggaren.com." : "Do you or your company run your own sites? Create your own staff register QR code at byggliggaren.com."}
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
                {lang === "sv" ? "Klar" : "Done"}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`${isLoggen ? "theme-loggen restaurant-checkin " : ""}checkin-controls min-h-screen flex flex-col bg-background text-foreground`}>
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
                <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Fler val"><MoreVertical className="h-4 w-4" /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="checkin-controls rounded-md">
                <DropdownMenuItem onSelect={() => setIdScanOpen(true)}><ScanLine className="h-4 w-4 mr-2" />ID-skanning</DropdownMenuItem>
                {!isPizza && !isLoggen && employeeId && <DropdownMenuItem onSelect={async () => {
                  try {
                    const info = await callCompletion({ data: { token, employeeId } });
                    if (info.pending) return alert(lang === "sv" ? "Din komplettering väntar på projektadmins granskning." : "Your details are awaiting administrator review.");
                    if (!info.missing.length) return alert(lang === "sv" ? "Dina uppgifter är redan kompletterade." : "Your details are already complete.");
                    setCompletion({ ...info, employeeId });
                  } catch { alert(lang === "sv" ? "Checka in på denna enhet först." : "Check in on this device first."); }
                }}>{lang === "sv" ? "Komplettera mina uppgifter" : "Complete my details"}</DropdownMenuItem>}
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
          <label className="block text-sm font-medium mb-2">{t.selectName}</label>
          <Select value={employeeId} onValueChange={setEmployeeId}>
            <SelectTrigger className={`h-12 text-base${isLoggen ? " bg-card" : ""}`}><SelectValue placeholder={t.selectPlaceholder} /></SelectTrigger>
            <SelectContent className="checkin-controls rounded-md">
              {employees?.length ? employees.map((e: any) => (
                <SelectItem key={e.id} value={e.id} className="text-base py-3">
                  {e.name} {e.role ? <span className="text-muted-foreground">· {e.role}</span> : null}
                </SelectItem>
              )) : <div className="px-3 py-2 text-sm text-muted-foreground">{t.noEmployees}</div>}
            </SelectContent>
          </Select>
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
              {project?.active && (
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
          version={pendingPlan.version} filename={pendingPlan.filename} onClose={() => setPendingPlan(null)}
          onAccepted={() => { setPendingPlan(null); void act("in"); }} />}
        <Dialog open={regOpen} onOpenChange={(o) => { setRegOpen(o); if (!o) resetReg(); }}>
          <DialogContent className="checkin-controls rounded-md max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{t.register}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <Button type="button" variant="outline" className="w-full gap-2" onClick={() => setIdScanOpen(true)}>
                <ScanLine className="h-4 w-4" /> ID-skanning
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
                    {lang === "sv"
                      ? "Projektet har en telefonbok. Genom att registrera dig godkänner du att ditt namn, din uppgift och ditt mobilnummer visas för andra på samma projekt."
                      : "This site has a phonebook. By registering you agree that your name, role and mobile number are shown to others on the same project."}
                  </p>
                )}

              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t.role}</label>
                <Input value={regRole} onChange={(e) => setRegRole(e.target.value)} placeholder={t.rolePlaceholder} />
              </div>
              {profileStore && (
                <div className="space-y-1.5 rounded-md border border-border bg-muted/40 p-3 text-sm">
                  <label className="flex items-start gap-2">
                    <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0" checked={regRemember} onChange={(e) => setRegRemember(e.target.checked)} />
                    <span>{lang === "sv" ? "Spara mina uppgifter krypterat i den här telefonen, så fylls de i på nästa arbetsplats" : "Save my details encrypted on this phone, so they are filled in at the next site"}</span>
                  </label>
                  {regFromPhone && (
                    <p className="text-xs text-muted-foreground">
                      {lang === "sv" ? "Uppgifterna är hämtade från din telefon. " : "The details were filled in from your phone. "}
                      <button type="button" className="underline" onClick={() => { void clearWorkerProfile(); resetReg(); }}>
                        {lang === "sv" ? "Glöm mina uppgifter" : "Forget my details"}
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
          </DialogContent>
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

        <div className="grid grid-cols-1 gap-4 pt-2">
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
        </div>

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

        <div className="mt-6 flex flex-col items-center gap-2">
          <InstallAppButton variant="ghost" label="Använd app" className="w-full max-w-[260px] justify-center rounded-md!" />
          {showRound && myStatus?.type === "in" && (
            <Button asChild variant="ghost" className="w-full max-w-[260px] justify-center gap-2 border border-border">
              <Link to="/rond/$token" params={{ token }}><ClipboardCheck className="h-4 w-4" />{lang === "sv" ? "Starta skyddsrond" : "Start safety round"}</Link>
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
              <BookUser className="h-4 w-4" /> Telefonbok
            </Button>
          )}
          {docsAvailability?.show && (
            <Button
              variant="ghost"
              className="w-full max-w-[260px] justify-center gap-2 border border-border"
              onClick={() => { window.location.href = `/dokument/${token}?e=${employeeId}`; }}
            >
              <FileText className="h-4 w-4" /> {lang === "sv" ? "Arbetsmiljö & Dokument" : "Work environment & documents"}
            </Button>
          )}

          {!nativeApp && !isPizza && !isLoggen && <RecommendButton variant="ghost" label="Rekommendera Byggliggaren" className="w-full max-w-[260px] rounded-md!" />}
        </div>



        <StandaloneCloseButton />
      </main>

      <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 py-4 text-center text-xs text-muted-foreground">
        {!isPizza && !isLoggen && <Link to="/kontrollbesok/$token" params={{ token }} className="hover:text-foreground hover:underline">Skatteverket / Kontrollbesök</Link>}
        <a href="/gdpr" className="hover:text-foreground hover:underline">{t.gdpr}</a>
      </footer>

      <ReviewPrompt
        eligible={!!reviewCheck?.eligible}
        storageKey={`review-prompt:worker:${employeeId}`}
        laterDays={reviewCheck?.laterDays}
        optoutDays={reviewCheck?.optoutDays}
        optoutLabel={lang === "sv" ? "Ej intresserad" : "Not interested"}
        title={isPizza ? (lang === "sv" ? "Nöjd med Pizzaregistret?" : "Happy with Pizzaregistret?") : lang === "sv" ? "Nöjd med Byggliggaren?" : "Happy with Byggliggaren?"}
        body={
          lang === "sv"
            ? "Ge oss gärna en recension på Google – det tar 30 sekunder."
            : "Please leave us a Google review – it only takes 30 seconds."
        }
        ctaLabel={lang === "sv" ? "Ge oss en recension" : "Leave a review"}
        laterLabel={lang === "sv" ? "Senare" : "Later"}
      />
    </div>
  );
}



function StandaloneCloseButton() {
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
        <X className="h-4 w-4" /> Stäng vy
      </Button>
    </div>
  );
}
