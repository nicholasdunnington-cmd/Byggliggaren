import { SKATTEVERKET_LINKS } from "@/lib/skatteverket-links";
import { useServerFn } from "@tanstack/react-start";
import { getAppProjects } from "@/lib/app-project-access.functions";
import { useAppMode } from "@/lib/app-mode";
import { appWebManagedText } from "@/lib/app-identity";
import { hasWorkshopFreeMonth } from "@/lib/workshop-free-month";
import { OrgNrCompanyFields } from "@/components/OrgNrCompanyFields";
import { createFileRoute, Link, useNavigate, redirect } from "@tanstack/react-router";
import type { Database } from "@/integrations/supabase/types";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { CtaPill } from "@/components/CtaPill";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { fetchProjects } from "@/lib/queries";
import { readPostLoginIntent, clearPostLoginIntent } from "@/lib/post-login-redirect";
import { supabase } from "@/integrations/supabase/client";
import { Plus, MapPin, ArrowRight, CheckCircle2, AlertCircle, Zap, ChevronDown, X } from "lucide-react";
import { AUTO_OPEN_SESSION_KEY, opensNewProjectAsPage, shouldAutoOpenNewProject, termsStartAccepted, usesSimpleProjectStart } from "@/lib/project-start";
import { toast } from "sonner";
import { sendTransactionalEmail } from "@/lib/email/send";
import { TERMS_VERSION } from "@/lib/terms";
import { getSiteBrand } from "@/lib/site-brand";
import { trackProjectCreated } from "@/lib/gtag";
import { activationPrice, PROJECT_NET, rememberAddonChoice } from "@/lib/addon-bundle";
import { CONSTRUCTION_ADDON_NAME, CONSTRUCTION_ADDON_NET } from "@/lib/construction-addon";
import { restaurantPageHead } from "@/lib/restaurant-settings";
import { useFormViewport } from "@/hooks/use-form-viewport";
import { futureStartDate, formatSvDate } from "@/lib/deferred-start";
import { WelcomeInfoDialog } from "@/components/WelcomeInfoDialog";
import { CopyFromProjectPanel } from "@/components/CopyFromProjectPanel";
import { copyIntoNewProject, fetchCopyPreview, fetchCopySources } from "@/lib/project-copy";
import { defaultCopyOptions, type CopyOptions } from "@/lib/project-copy-plan";
import { groupSites, maxExtraSites, sitesLabel, subscriptionsWithFreeSlots } from "@/lib/restaurant-sites";
import { clearPrefill, INVITE_STORAGE_KEY, PERMIT_STORAGE_KEY, readPrefill, TENDER_STORAGE_KEY, WORKSHOP_STORAGE_KEY, type InvitePrefill } from "@/lib/scb-invite";

export const Route = createFileRoute("/projekt")({
  // Sessionen finns bara i webbläsaren; kontrollen på servern skickade alltid via inloggningssidan.
  ssr: false,
  // ?stalle=<huvudverksamhet> öppnar "Ny verksamhet" kopplad till det abonnemanget.
  // ?ny=1 visar "Nytt projekt" som egen sida i appen (App Store-appen); webben använder rutan.
  validateSearch: (s: Record<string, unknown>): { stalle?: string; ny?: "1" } => ({
    stalle: typeof s.stalle === "string" ? s.stalle : undefined,
    ny: s.ny === "1" || s.ny === 1 ? "1" : undefined,
  }),
  head: () => getSiteBrand() === "personalloggen" ? restaurantPageHead("Verksamheter", "Skapa och hantera dina restauranger och caféer i Restaurangboken.") : ({
    meta: [
      { title: getSiteBrand() === "pizza" ? "Verksamheter – Pizzaregistret" : "Projekt – Byggliggaren" },
      { name: "description", content: "Hantera dina byggprojekt och personalliggare." },
      { property: "og:title", content: getSiteBrand() === "pizza" ? "Verksamheter – Pizzaregistret" : "Projekt – Byggliggaren" },
      { property: "og:description", content: "Hantera dina byggprojekt och personalliggare." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: async () => {
    const { data } = await Promise.race([
      supabase.auth.getSession(),
      new Promise<Awaited<ReturnType<typeof supabase.auth.getSession>>>((resolve) => {
        setTimeout(() => resolve({ data: { session: null }, error: null }), 8000);
      }),
    ]);
    if (!data.session) throw redirect({ to: "/login" });
  },
  component: ProjectsList,
});

const INDUSTRIES = [
  { value: "bygg", label: "Bygg och anläggning" },
  { value: "restaurang", label: "Restaurang, café, bar och catering" },
  { value: "frisor", label: "Frisör, skönhets- och kroppsvård" },
  { value: "fordonsservice", label: "Fordonsservice och bilverkstad" },
  { value: "livsmedelsgrossist", label: "Livsmedels- och tobaksgrossist" },
  { value: "tvatteri", label: "Tvätteri" },
] as const;

function ProjectsList() {
  const { data: projects, refetch, isLoading } = useQuery({ queryKey: ["projects"], queryFn: fetchProjects });
  const [open, setOpen] = useState(false);
  const [brand] = useState(() => getSiteBrand());
  const isPizza = brand === "pizza";
  const isLoggen = brand === "personalloggen";
  const appMode = useAppMode();
  const nativeApp = appMode.native;
  const loadAppProjects = useServerFn(getAppProjects);
  const { data: appProjects, isLoading: appProjectsLoading } = useQuery({ queryKey: ["app-projects"], queryFn: () => loadAppProjects({}), enabled: nativeApp && brand === "byggliggaren" });
  const { stalle, ny } = Route.useSearch();
  const navigateTo = useNavigate();
  // App Store-appen: formuläret är en egen sida under det vanliga sidhuvudet; webben och sparad webbapp behåller rutan.
  const pageOpen = opensNewProjectAsPage({ native: nativeApp, requested: ny === "1" });
  const formOpen = open || pageOpen;
  const pagePushed = useRef(false);
  useEffect(() => {
    if (!nativeApp || !open) return;
    setOpen(false);
    if (!pageOpen) { pagePushed.current = true; void navigateTo({ to: "/projekt", search: { ny: "1" } }); }
  }, [nativeApp, open, pageOpen, navigateTo]);
  useEffect(() => { if (pageOpen) window.scrollTo(0, 0); }, [pageOpen]);
  const formViewport = useFormViewport(!isPizza && open && !nativeApp);
  const [industry, setIndustry] = useState<string>(() => (brand !== "byggliggaren" ? "restaurang" : "bygg"));
  const [extraSites, setExtraSites] = useState<{ name: string; address: string; city: string }[]>([]);
  const [ongoing, setOngoing] = useState(false);
  const [startInput, setStartInput] = useState("");
  const startInFuture = futureStartDate(startInput);
  // Byggliggaren och Restaurangboken: förkryssat så att starten inte fastnar; rutan syns och kan kryssas ur.
  const [acceptedTerms, setAcceptedTerms] = useState(() => termsStartAccepted(getSiteBrand()));
  const [creating, setCreating] = useState(false);
  const canCopy = brand === "byggliggaren";
  const [copySourceId, setCopySourceId] = useState("");
  const [copyOptions, setCopyOptions] = useState<CopyOptions | null>(null);
  const [ownerEmail, setOwnerEmail] = useState<string | null>(null);
  const { data: copySources } = useQuery({
    queryKey: ["copy_sources"],
    queryFn: fetchCopySources,
    enabled: canCopy && formOpen,
  });
  const { data: copyPreview, isLoading: copyPreviewLoading } = useQuery({
    queryKey: ["copy_preview", copySourceId],
    queryFn: () => fetchCopyPreview(copySourceId),
    enabled: canCopy && !!copySourceId,
  });
  const copySource = copySources?.find((s) => s.id === copySourceId);
  useEffect(() => {
    setCopyOptions(copyPreview ? defaultCopyOptions(copyPreview.companies, copyPreview.settings, copyPreview.members) : null);
  }, [copyPreview]);
  useEffect(() => {
    if (!canCopy || !formOpen) return;
    void supabase.auth.getSession().then(({ data }) => setOwnerEmail(data.session?.user.email ?? null));
  }, [canCopy, formOpen]);
  useEffect(() => {
    if (!formOpen) setCopySourceId("");
  }, [formOpen]);
  // Byggliggaren och Restaurangboken: bara namnet syns först; övriga uppgifter fälls ut och kan fyllas i senare.
  const simpleStart = usesSimpleProjectStart(brand);
  const [showMore, setShowMore] = useState(false);
  useEffect(() => {
    if (!formOpen) setShowMore(false);
  }, [formOpen]);
  // Restaurangboken: den som är upplagd som personal ska inte mötas av formuläret för ny verksamhet.
  const { data: staffIds, isLoading: staffLoading } = useQuery({
    queryKey: ["my-employee-ids"],
    queryFn: async () => ((await supabase.rpc("my_employee_ids")).data ?? []) as string[],
    enabled: isLoggen,
  });
  const isStaff = isLoggen && (staffIds?.length ?? 0) > 0;
  // Ny användare utan projekt: öppna formuläret direkt, en gång per besök.
  useEffect(() => {
    if (isLoggen && staffLoading) return;
    if (!appMode.ready || (nativeApp && (appProjectsLoading || (appProjects?.length ?? 0) > 0))) return;
    let alreadyOffered = true;
    try { alreadyOffered = !!window.sessionStorage.getItem(AUTO_OPEN_SESSION_KEY); } catch { /* ignore */ }
    if (!shouldAutoOpenNewProject({ brand, loaded: !isLoading && !!projects, projectCount: projects?.length ?? 0, alreadyOffered, staff: isStaff })) return;
    try { window.sessionStorage.setItem(AUTO_OPEN_SESSION_KEY, "1"); } catch { /* ignore */ }
    setOpen(true);
  }, [brand, isLoading, projects, appMode.ready, nativeApp, appProjectsLoading, appProjects, isLoggen, staffLoading, isStaff]);
  // Restaurangboken: upp till tre verksamhetsställen ingår i samma abonnemang.
  const [userId, setUserId] = useState<string | null>(null);
  const [attachTo, setAttachTo] = useState("");
  useEffect(() => {
    if (!isLoggen || !open) return;
    void supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
  }, [isLoggen, open]);
  useEffect(() => {
    if (!open) setAttachTo("");
  }, [open]);
  // "+ Nytt ställe" inne i en verksamhet: öppna formuläret med rätt abonnemang valt.
  useEffect(() => {
    if (!isLoggen || !stalle || isLoading || !projects) return;
    if (projects.some((p) => p.id === stalle && !p.parent_project_id)) {
      setAttachTo(stalle);
      setOpen(true);
    }
    navigateTo({ to: "/projekt", search: {}, replace: true });
  }, [isLoggen, stalle, isLoading, projects, navigateTo]);
  const subscriptionOptions = isLoggen && userId ? subscriptionsWithFreeSlots(projects ?? [], userId) : [];
  const attachSel = subscriptionOptions.find((o) => o.id === attachTo) ?? null;
  const maxExtras = isLoggen ? maxExtraSites(attachSel) : Number.POSITIVE_INFINITY;
  useEffect(() => {
    setExtraSites((prev) => (prev.length > maxExtras ? prev.slice(0, maxExtras) : prev));
  }, [maxExtras]);
  // Restaurangboken: personlig startlänk från SCB-listan öppnar "Ny verksamhet" med namn och adress ifyllda.
  // Byggliggaren: samma flöde för nya verkstäder, med branschen förvald till fordonsservice.
  // Byggliggaren: bygglovslänken (byggherre med nytt bygglov) har företräde och öppnar ett byggprojekt.
  const inviteKeys = isLoggen ? INVITE_STORAGE_KEY : brand === "byggliggaren" ? `${TENDER_STORAGE_KEY}|${PERMIT_STORAGE_KEY}|${WORKSHOP_STORAGE_KEY}` : "";
  const [inviteKey, setInviteKey] = useState<string | null>(null);
  const [invite, setInvite] = useState<InvitePrefill | null>(null);
  useEffect(() => {
    if (!inviteKeys || isLoading || !projects) return;
    for (const key of inviteKeys.split("|")) {
      const p = readPrefill(key);
      if (!p) continue;
      if (projects.some((x) => x.name.trim().toLowerCase() === p.name.toLowerCase())) { clearPrefill(key); continue; }
      setInvite(p);
      setInviteKey(key);
      if (isLoggen) void supabase.rpc("scb_invite_step", { _token: p.token, _step: "signed_in" });
      else setIndustry(key === WORKSHOP_STORAGE_KEY ? "fordonsservice" : "bygg");
      setOpen(true);
      return;
    }
  }, [inviteKeys, isLoggen, isLoading, projects]);
  function onDialogChange(next: boolean) {
    setOpen(next);
    if (!next && invite && inviteKey) { clearPrefill(inviteKey); setInvite(null); }
  }
  function closePage() {
    if (invite && inviteKey) { clearPrefill(inviteKey); setInvite(null); }
    if (pagePushed.current) { pagePushed.current = false; window.history.back(); }
    else void navigateTo({ to: "/projekt", search: {}, replace: true });
  }


  const isBygg = industry === "bygg";
  // Valfritt tillägg som betalas i samma betalning vid aktiveringen.
  const [wantAddon, setWantAddon] = useState(false);
  const addonOffered = canCopy && isBygg;
  const navigate = useNavigate();
  // Ifyllda uppgifter från en personlig startlänk visas alltid, så att kunden kan kontrollera dem.
  const moreOpen = !simpleStart || showMore || !!invite;


  const MAX_PROJECTS = 10;
  const today = new Date().toISOString().slice(0, 10);
  // Ett extra verksamhetsställe följer huvudverksamhetens abonnemang.
  const subscriptionOf = (p: NonNullable<typeof projects>[number]) =>
    p.parent_project_id ? projects?.find((x) => x.id === p.parent_project_id)?.stripe_subscription_id ?? null : p.stripe_subscription_id;
  // Restaurangboken: ett abonnemang visas som ett kort, med sina verksamhetsställen inuti.
  const topLevel = groupSites(projects ?? []);
  const activeProjects = topLevel.filter((p) => p.active);
  const archivedProjects = topLevel.filter(
    (p) => !p.active && (!!subscriptionOf(p) || (!!p.end_date && p.end_date < today)),
  );
  const pendingProjects = topLevel.filter(
    (p) => !p.active && !subscriptionOf(p) && !(p.end_date && p.end_date < today),
  );

  async function onCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (creating) return;
    const f = new FormData(e.currentTarget);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return toast.error("Du måste vara inloggad");
    const ownedCount = (projects ?? []).filter((p) => p.owner_id === user.id).length;
    if (ownedCount >= MAX_PROJECTS) {
      return toast.error(`Du har nått maxgränsen på ${MAX_PROJECTS} projekt. Ta bort ett befintligt projekt för att skapa ett nytt.`);
    }
    const payload = {
      owner_id: user.id,
      industry: String(f.get("industry") || "bygg"),

      name: String(f.get("name") || "").trim(),
      address: String(f.get("address") || "").trim(),
      city: String(f.get("city") || "").trim(),
      byggherre: String(f.get("byggherre") || "").trim(),
      ...(isBygg ? { byggherre_org_nr: String(f.get("byggherre_org_nr") || "").trim() } : {}),
      huvudentreprenor: String(f.get("huvudentreprenor") || "").trim(),
      org_nr: String(f.get("org_nr") || "").trim(),
      skv_id: String(f.get("skv_id") || "").trim(),
      start_date: (f.get("start_date") as string) || null,
      end_date: ongoing ? null : (f.get("end_date") as string) || null,
      terms_version: TERMS_VERSION,
      terms_accepted_at: new Date().toISOString(),
      site_brand: brand,
      ...(isLoggen && attachSel ? { parent_project_id: attachSel.id } : {}),
    } as any;
    if (!payload.name) return toast.error(isBygg ? "Projektnamn krävs" : "Namn på arbetsställe krävs");
    if (!acceptedTerms) return toast.error("Du behöver godkänna användarvillkoren");
    const extras = isBygg ? [] : extraSites.filter((s) => s.name.trim()).slice(0, maxExtras);
    if (ownedCount + 1 + extras.length > MAX_PROJECTS) {
      return toast.error(`Du kan max ha ${MAX_PROJECTS} arbetsställen. Ta bort något befintligt eller lägg till färre.`);
    }
    setCreating(true);
    const { data, error } = await supabase.from("projects").insert(payload).select().single();
    if (error) {
      setCreating(false);
      return toast.error(error.message);
    }
    if (canCopy && isBygg && copySourceId && copyPreview && copyOptions) {
      try {
        const r = await copyIntoNewProject(copyPreview, data.id, copyOptions, { id: user.id, email: user.email });
        const parts = [
          r.companies ? `${r.companies} företag` : "",
          r.people ? `${r.people} personer` : "",
          r.settings ? "inställningarna" : "",
          r.invites ? `${r.invites} inbjudningar` : "",
        ].filter(Boolean);
        if (parts.length) toast.success(`Projektet skapat – ${parts.join(", ").replace(/, ([^,]*)$/, " och $1")} fördes över.`);
      } catch (err) {
        toast.error(`Projektet skapades, men allt kunde inte föras över: ${err instanceof Error ? err.message : "okänt fel"}. Du kan hämta resten under Personer & företag.`);
      }
    }
    setCreating(false);
    void trackProjectCreated(data.id, { id: user.id, previousOwnedCount: ownedCount });
    if (addonOffered && wantAddon) rememberAddonChoice(data.id, true);
    setWantAddon(false);
    if (invite) {
      void supabase.rpc(isLoggen ? "scb_invite_registered" : inviteKey === TENDER_STORAGE_KEY ? "tender_invite_registered" : inviteKey === PERMIT_STORAGE_KEY ? "permit_invite_registered" : "workshop_invite_registered", { _token: invite.token });
      clearPrefill(inviteKey ?? undefined);
      setInvite(null);
    }
    if (extras.length) {
      const { error: extraError } = await supabase.from("projects").insert(
        extras.map((s) => ({
          ...payload,
          ...(isLoggen ? { parent_project_id: attachSel?.id ?? data.id } : {}),
          name: s.name.trim(),
          address: s.address.trim(),
          city: s.city.trim(),
        })),
      );
      if (extraError) toast.error(`Kunde inte skapa alla arbetsställen: ${extraError.message}`);
      else toast.success(`${extras.length + 1} arbetsställen skapade`);
    }

    // Fire-and-forget admin notification
    void sendTransactionalEmail({
      templateName: "admin-notification",
      idempotencyKey: `admin-project-created-${data.id}`,
      templateData: {
        event: "project_created",
        siteBrand: brand,
        userEmail: user.email,
        userName: user.user_metadata?.full_name || user.user_metadata?.name || "",
        projectName: payload.name,
        projectAddress: payload.address,
        projectCity: payload.city,
        createdAt: new Date().toISOString(),
      },
    });
    setOpen(false);
    setExtraSites([]);
    setOngoing(false);
    setAcceptedTerms(termsStartAccepted(brand));


    await refetch();
    if (readPostLoginIntent() === "fortnox") {
      clearPostLoginIntent();
      navigate({ to: "/projects/$id/fortnox", params: { id: data.id } });
      return;
    }
    navigate({ to: "/projects/$id", params: { id: data.id }, replace: pageOpen });
  }


  const formBody = (
    <>
            {brand === "byggliggaren" && projects?.length === 0 && (
              <p className={pageOpen ? "mt-3 text-sm leading-snug text-muted-foreground" : "shrink-0 px-4 pt-3 text-xs leading-snug text-muted-foreground"}>
                Ska du till ett befintligt projekt? Be ansvarig bjuda in din e-post via Inställningar → Behörigheter. För incheckning använder du projektets QR-kod.
              </p>
            )}
            <form onSubmit={onCreate} onChange={(e) => { const t = e.target as unknown as HTMLInputElement; if (t.name === "start_date") setStartInput(t.value); }} className={pageOpen ? "app-project-form space-y-3.5 pt-4" : isLoggen ? "flex min-h-0 flex-1 flex-col" : "space-y-2.5 px-4 pb-4 pt-3 overflow-y-auto flex-1"}>
              <div className={pageOpen ? "flex flex-col gap-4" : isLoggen ? "min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4 [&_input]:text-base" : "contents"}>
              {isPizza || isLoggen ? (
                <input type="hidden" name="industry" value="restaurang" />
              ) : (
              <div className="min-w-0 space-y-1">
                <Label htmlFor="industry" className="text-xs text-muted-foreground">Bransch *</Label>
                <select
                  id="industry"
                  name="industry"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="h-9 w-full min-w-0 max-w-full rounded-md border border-input bg-background px-2 text-base md:text-sm"
                >
                  {INDUSTRIES.map((i) => (
                    <option key={i.value} value={i.value}>{i.label}</option>
                  ))}
                </select>
              </div>
              )}
              {canCopy && isBygg && copySources && copySources.length > 0 && (
                <CopyFromProjectPanel
                  sources={copySources}
                  sourceId={copySourceId}
                  onSourceChange={setCopySourceId}
                  preview={copyPreview}
                  loading={copyPreviewLoading}
                  options={copyOptions}
                  onOptionsChange={setCopyOptions}
                  ownerEmail={ownerEmail}
                />
              )}
              {isLoggen && subscriptionOptions.length > 0 && (
                <div className="min-w-0 space-y-1">
                  <Label htmlFor="attach_to" className="text-xs text-muted-foreground">Abonnemang</Label>
                  <select
                    id="attach_to"
                    value={attachTo}
                    onChange={(e) => setAttachTo(e.target.value)}
                    className="h-9 w-full min-w-0 max-w-full rounded-md border border-input bg-background px-2 text-base md:text-sm"
                  >
                    <option value="">Nytt abonnemang – 849 kr/mån, upp till tre ställen</option>
                    {subscriptionOptions.map((o) => (
                      <option key={o.id} value={o.id}>Ingår i {o.name} (plats för {o.free} till)</option>
                    ))}
                  </select>
                </div>
              )}
              {invite && (
                <p className="rounded-md bg-primary/10 px-3 py-2 text-xs leading-snug text-foreground">
                  {inviteKey === TENDER_STORAGE_KEY ? "Vi har fyllt i projektet, beställaren och ert företag från upphandlingen. Kontrollera uppgifterna, fyll i datum, godkänn villkoren och klicka på Skapa projekt." : inviteKey === PERMIT_STORAGE_KEY ? "Vi har fyllt i fastigheten och byggherren från bygglovet. Kontrollera uppgifterna, fyll i datum, godkänn villkoren och klicka på Skapa projekt." : `Vi har fyllt i uppgifterna från företagsregistret. Kontrollera uppgifterna, godkänn villkoren och klicka på ${isPizza || isLoggen ? "Skapa verksamhet" : "Skapa projekt"}.`}
                </p>
              )}
              <Field name="name" label={isBygg ? "Projektnamn" : isPizza ? "Pizzerians namn" : isLoggen ? "Verksamhetens namn" : "Namn på arbetsställe"} required defaultValue={invite?.name} placeholder={simpleStart && isBygg ? "t.ex. Villa Ekbacken eller Storgatan 12" : simpleStart && isLoggen ? "t.ex. Café Solsidan" : undefined} />
              {simpleStart && !invite && (
                <button
                  type="button"
                  onClick={() => setShowMore((v) => !v)}
                  aria-expanded={showMore}
                  className="flex items-center gap-1 py-1 text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
                >
                  Fler uppgifter (kan fyllas i senare)
                  <ChevronDown className={"h-3.5 w-3.5 transition-transform " + (showMore ? "rotate-180" : "")} />
                </button>
              )}
              <MoreFields wrap={simpleStart} open={moreOpen} className="contents">
              <div className="grid grid-cols-2 gap-2.5">
                <Field name="address" label="Adress" defaultValue={invite?.address} />
                <Field name="city" label="Ort" defaultValue={invite?.city} />
              </div>
              {!isBygg && maxExtras > 0 && (
                <div className="space-y-2 rounded-md border border-border p-2.5">
                  <p className="text-[11px] leading-snug text-muted-foreground">
                    {isLoggen
                      ? attachSel
                        ? `Du kan lägga till ${maxExtras} ställe till i samma abonnemang. Varje ställe får sin egen personalliggare och egen QR-kod.`
                        : "Har du flera enheter? I priset ingår upp till tre verksamhetsställen. Varje café eller restaurang får sin egen personalliggare och egen QR-kod."
                      : <>{isPizza ? "Har du flera pizzerior? Varje restaurang" : "Har du flera verksamhetsställen? Varje lokal"} får sin egen personalliggare och egen QR-kod.</>}
                  </p>
                  {extraSites.map((site, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium">Verksamhetsställe {idx + 2}</span>
                        <button
                          type="button"
                          onClick={() => setExtraSites((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-xs text-muted-foreground hover:text-foreground underline"
                        >
                          Ta bort
                        </button>
                      </div>
                      <Input
                        value={site.name}
                        onChange={(e) =>
                          setExtraSites((prev) => prev.map((s, i) => (i === idx ? { ...s, name: e.target.value } : s)))
                        }
                        placeholder="Namn på arbetsställe"
                        className="h-9 w-full min-w-0 text-base md:text-sm"
                      />
                      <div className="grid grid-cols-2 gap-2.5">
                        <Input
                          value={site.address}
                          onChange={(e) =>
                            setExtraSites((prev) => prev.map((s, i) => (i === idx ? { ...s, address: e.target.value } : s)))
                          }
                          placeholder="Adress"
                          className="h-9 w-full min-w-0 text-base md:text-sm"
                        />
                        <Input
                          value={site.city}
                          onChange={(e) =>
                            setExtraSites((prev) => prev.map((s, i) => (i === idx ? { ...s, city: e.target.value } : s)))
                          }
                          placeholder="Ort"
                          className="h-9 w-full min-w-0 text-base md:text-sm"
                        />
                      </div>
                    </div>
                  ))}
                  {extraSites.length < maxExtras ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => setExtraSites((prev) => [...prev, { name: "", address: "", city: "" }])}
                  >
                    <Plus className="h-3.5 w-3.5 mr-1.5" />Lägg till verksamhetsställe
                  </Button>
                  ) : isLoggen ? (
                    <p className="text-[11px] leading-snug text-muted-foreground">Tre verksamhetsställen ingår per abonnemang. Behöver du fler skapar du en ny verksamhet med eget abonnemang.</p>
                  ) : null}
                </div>
              )}
              {isBygg ? (
                <>
                  <OrgNrCompanyFields orgFieldName="byggherre_org_nr" nameFieldName="byggherre" orgLabel="Byggherrens organisationsnummer" nameLabel="Byggherre (beställare)" defaultName={invite?.byggherre ?? ""} hideHelp wrapperClassName="min-w-0 space-y-1" labelClassName="text-xs text-muted-foreground" inputClassName="h-9 w-full min-w-0 max-w-full appearance-none text-base md:text-sm" />
                  <div className="space-y-0.5 border-t border-border pt-2.5">
                    <p className="text-xs font-medium">Huvudentreprenör – företaget som ansvarar för entreprenaden</p>
                  </div>
                  <OrgNrCompanyFields
                    key={`hu-${copySourceId}-${invite?.orgNr ?? ""}`}
                    nameFieldName="huvudentreprenor"
                    hideHelp
                    orgLabel="Huvudentreprenörens organisationsnummer"
                    nameLabel="Huvudentreprenörens företagsnamn"
                    defaultOrgNr={(invite?.huvudentreprenor ? invite.orgNr : copySource?.org_nr) ?? ""}
                    defaultName={invite?.huvudentreprenor ?? copySource?.huvudentreprenor ?? ""}
                    wrapperClassName="min-w-0 space-y-1"
                    labelClassName="text-xs text-muted-foreground"
                    inputClassName="h-9 w-full min-w-0 max-w-full appearance-none text-base md:text-sm"
                  />
                  <Field
                    name="skv_id"
                    label="Byggarbetsplatsens ID hos Skatteverket (SKV ID)"
                    labelAction={<a href={SKATTEVERKET_LINKS.construction.href} target="_blank" rel="noopener noreferrer" className="shrink-0 text-xs text-primary underline underline-offset-2">Skatteverket ↗</a>}
                  />
                </>
              ) : (
                <>
                  <Field name="huvudentreprenor" label={isPizza ? "Företagsnamn (som driver pizzerian)" : isLoggen ? "Företagsnamn (som driver verksamheten)" : "Verksamhetsansvarig (företag)"} defaultValue={invite?.company} />
                  <div className="grid grid-cols-2 gap-2.5">
                    <Field key={`org-${copySourceId}`} name="org_nr" label="Org.nummer" defaultValue={invite?.orgNr} />
                  </div>
                </>
              )}
              {!isBygg && (
                <p className="text-[11px] leading-snug text-muted-foreground -mt-0.5">
                  {isPizza || isLoggen ? "Restauranger och caféer behöver ingen anmälan av byggarbetsplats till Skatteverket – liggaren förs per restauranglokal." : "För den här branschen behövs ingen anmälan av byggarbetsplats till Skatteverket – liggaren förs per verksamhetslokal."}
                </p>
              )}
              </MoreFields>
              <div className={pageOpen ? "min-w-0 space-y-4" : isLoggen ? "min-w-0 space-y-3" : moreOpen ? "min-w-0 space-y-2 pt-2.5" : "min-w-0 space-y-2"}>
              <MoreFields wrap={simpleStart} open={moreOpen} className={pageOpen ? "space-y-4" : "space-y-2"}>
              <div className="grid grid-cols-2 gap-2.5">
                <Field name="start_date" label={isPizza || isLoggen ? "Startdatum för liggaren" : "Startdatum"} type="date" />
                {ongoing ? (
                  <Field name="end_date_placeholder" label="Slutdatum" type="text" disabled placeholder="Tillsvidare" />
                ) : (
                  <Field name="end_date" label={isBygg ? "Slutdatum" : "Slutdatum (valfritt)"} type="date" />
                )}
              </div>
              {startInFuture && (
                <p className="rounded-md bg-success/10 px-3 py-2 text-xs leading-snug text-foreground">
                  Tips: aktivera direkt efter att du sparat för att skriva ut QR-skylten och göra inställningar. Månadsperioden börjar räknas först {formatSvDate(startInFuture)}.
                </p>
              )}
              <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                <Checkbox checked={ongoing} onCheckedChange={(v) => setOngoing(v === true)} />
                Tillsvidare (inget slutdatum)
              </label>
              </MoreFields>

              <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer">
                <Checkbox
                  className="mt-0.5"
                  checked={acceptedTerms}
                  onCheckedChange={(v) => setAcceptedTerms(v === true)}
                />
                <span className="leading-snug">
                  Jag godkänner{" "}
                  <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                    användarvillkoren
                  </a>{" "}
                  (version {TERMS_VERSION})
                </span>
              </label>



              {addonOffered && !nativeApp && (
                <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer">
                  <Checkbox className="mt-0.5" checked={wantAddon} onCheckedChange={(v) => setWantAddon(v === true)} />
                  <span className="leading-snug">
                    Lägg till {CONSTRUCTION_ADDON_NAME} (+{CONSTRUCTION_ADDON_NET} kr/mån exkl. moms) – valfritt tillägg som betalas i samma betalning
                  </span>
                </label>
              )}

              {nativeApp ? (
                <p className="text-[11px] leading-snug text-muted-foreground">{appWebManagedText(getSiteBrand())}</p>
              ) : isBygg ? (
                <div className="rounded-md border border-border bg-muted px-3 py-2.5" aria-live="polite">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-xs text-muted-foreground">Pris vid aktivering</span>
                    <span className="text-lg font-semibold text-foreground">{activationPrice(addonOffered && wantAddon).net} kr/mån</span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                    {addonOffered && wantAddon
                      ? `Personalliggare ${PROJECT_NET} kr + tillägg ${CONSTRUCTION_ADDON_NET} kr, exkl. moms (${activationPrice(true).grossLabel}).`
                      : `Exkl. moms (${activationPrice(false).grossLabel}).`}{" "}
                    Projektet skapas inaktivt och inget dras förrän du aktiverar det.
                  </p>
                </div>
              ) : (
              <p className="text-[11px] leading-snug text-muted-foreground">
                {isLoggen ? (attachSel
                    ? `Stället ingår i abonnemanget för ${attachSel.name} och är aktivt när ${attachSel.name} är aktiv – ingen extra kostnad.`
                    : "Första månaden är gratis. Verksamheten skapas inaktiv och inget dras förrän du aktiverar den – därefter 30 dagar gratis, sedan 849 kr/mån exkl. moms (1 061,25 kr inkl. moms) för upp till tre verksamhetsställen.")
                  : isPizza ? "Första månaden är gratis! Verksamheten skapas inaktiv – aktivera den för att börja registrera incheckningar. Inget dras de första 30 dagarna, därefter 299 kr/mån exkl. moms (373,75 kr inkl. moms) per pizzeria."
                  : hasWorkshopFreeMonth({ site_brand: brand, industry }) ? "Första månaden är gratis! Verkstaden skapas inaktiv – aktivera den för att börja registrera incheckningar. Inget dras de första 30 dagarna, därefter 299 kr/mån exkl. moms (373,75 kr inkl. moms)."
                  : "Arbetsstället skapas inaktivt. Aktivera för 299 kr/mån exkl. moms (373,75 kr inkl. moms) per verksamhetsställe för att börja registrera incheckningar."}
              </p>
              )}
              </div>
              </div>
              <div className={pageOpen ? "sticky bottom-0 -mx-4 mt-3 border-t border-border bg-background/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur" : isLoggen ? "shrink-0 px-4 py-3 bg-background border-t border-border" : "sticky bottom-0 -mx-4 px-4 py-3 bg-background/95 backdrop-blur border-t border-border mt-2"}>
                <Button type="submit" className={pageOpen ? "h-12 w-full text-base" : "w-full"} disabled={creating}>{creating ? "Skapar…" : isPizza || isLoggen ? "Skapa verksamhet" : "Skapa projekt"}</Button>
              </div>
            </form>
    </>
  );

  if (pageOpen) return (
    <AppShell>
      <div className="mx-auto max-w-lg">
        <div className="flex items-center gap-1">
          <Button type="button" variant="ghost" size="icon" className="-ml-2 h-11 w-11 shrink-0" aria-label="Stäng" onClick={closePage}><X className="h-5 w-5" /></Button>
          <h1 className="text-2xl font-semibold">Nytt projekt</h1>
        </div>
        {formBody}
      </div>
    </AppShell>
  );


  return (
    <AppShell>
      {brand === "byggliggaren" && (
        <WelcomeInfoDialog ready={!isLoading && !!projects && projects.length > 0} isNewCustomer={false} />
      )}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold">{isPizza || isLoggen ? "Verksamheter" : "Projekt"}</h1>
        <Dialog open={open && !nativeApp} onOpenChange={onDialogChange}>
          <DialogTrigger asChild>
            <CtaPill leftIcon={<Plus className="h-3.5 w-3.5" />} size="sm" className="activate-pulse">{isPizza || isLoggen ? "Ny verksamhet" : "Nytt projekt"}</CtaPill>
          </DialogTrigger>
          <DialogContent style={formViewport} className={isLoggen ? "max-w-md max-h-[min(88dvh,44rem)] overflow-hidden p-0 flex flex-col" : isPizza ? "max-w-md max-h-[85vh] overflow-hidden p-0 flex flex-col" : "max-w-md max-h-[85dvh] overflow-hidden p-0 flex flex-col"}>
            <DialogHeader className="shrink-0 bg-background/95 backdrop-blur px-4 pt-4 pb-2 border-b border-border">
              <DialogTitle className="text-base">{isPizza || isLoggen ? "Ny verksamhet" : "Nytt projekt"}</DialogTitle>
            </DialogHeader>
            {formBody}

          </DialogContent>
        </Dialog>
      </div>
      {canCopy && (projects?.some((p) => p.site_brand === "byggliggaren") ?? false) && (
        <p className="-mt-4 mb-5 text-xs leading-snug text-muted-foreground sm:text-right">
          Nytt projekt? Utgå från ett tidigare – företag, personal och inställningar följer med, så är det klart på någon minut.
        </p>
      )}

      {isLoading ? (
        <p className="text-muted-foreground text-sm">Laddar…</p>
      ) : (!projects || projects.length === 0) && !appProjects?.length ? (
        <div className="border border-dashed border-border rounded-md p-12 text-center">
          <p className="text-muted-foreground">{isPizza || isLoggen ? "Inga verksamheter än." : "Inga projekt än."}</p>
          <p className="text-sm text-muted-foreground mt-1">{isPizza || isLoggen ? "Skapa din första verksamhet för att börja – första månaden är gratis." : "Skapa ditt första projekt för att börja."}</p>
          {isStaff && (
            <p className="mt-3 text-sm">
              Jobbar du här? <Link to="/mina-pass" className="font-medium text-primary underline underline-offset-2">Gå till Mina pass</Link>
            </p>
          )}
          {brand === "byggliggaren" && (
            <p className="mt-3 text-xs leading-snug text-muted-foreground">
              Väntar du på ett projekt från en kollega? Be dem bjuda in din e-post via Inställningar → Behörigheter. För incheckning använder du projektets QR-kod.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {activeProjects.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-foreground mb-2">{isPizza || isLoggen ? "Aktiva verksamheter" : "Aktiva projekt"}</h2>
              <ProjectList projects={activeProjects} all={projects ?? []} status="active" />
            </section>
          )}
          {pendingProjects.length > 0 && (
            <section>
              {isPizza && <p className="mb-2 rounded-md bg-primary/10 px-3 py-2 text-sm font-medium text-primary">Första månaden gratis – aktivera din pizzeria, inget dras de första 30 dagarna.</p>}
              {isLoggen && <p className="mb-2 rounded-md bg-primary/10 px-3 py-2 text-sm font-medium text-primary">Första månaden gratis – aktivera din verksamhet, inget dras de första 30 dagarna.</p>}
              <h2 className="text-sm font-semibold text-foreground mb-2">{isPizza || isLoggen ? "Inaktiva verksamheter" : "Projekt ännu ej aktiverat"}</h2>
              <ProjectList projects={pendingProjects} all={projects ?? []} status="pending" />
            </section>
          )}
          {archivedProjects.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-muted-foreground mb-2">{isPizza || isLoggen ? "Avslutade verksamheter" : "Avslutade/arkiverade projekt"}</h2>
              <ProjectList projects={archivedProjects} all={projects ?? []} status="archived" />
            </section>
          )}
        </div>
      )}
      {nativeApp && appProjects && appProjects.length > 0 && <section className="mt-6 border-t border-border pt-5"><h2 className="mb-2 text-sm font-semibold">Tilldelade projekt</h2><ul className="divide-y divide-border">{appProjects.map(p => <li key={p.id}><Button variant="ghost" asChild className="h-auto w-full justify-between gap-3 py-4"><Link to="/app-projects/$id" params={{ id: p.id }}><span className="min-w-0 text-left"><span className="block truncate font-medium">{p.name}</span><span className="mt-1 block text-xs text-muted-foreground">{p.role === "builder" ? "Byggherre · Skrivskyddat" : "UE-chef · Eget företag"}</span></span><ArrowRight className="h-4 w-4 shrink-0" /></Link></Button></li>)}</ul></section>}
    </AppShell>
  );
}

type ProjectRow = Database["public"]["Tables"]["projects"]["Row"];

function ProjectList({ projects, all, status }: { projects: (ProjectRow & { sites: ProjectRow[] })[]; all: ProjectRow[]; status: "active" | "pending" | "archived" }) {
  // I appskalet visas ingen aktiveringsknapp – aktivering sker på webbplatsen.
  const nativeApp = useAppMode().native;
  return (
    <ul className="divide-y divide-border border border-border rounded-md bg-card">
      {projects.map((p) => {
        const parent = p.parent_project_id ? all.find((x) => x.id === p.parent_project_id) ?? null : null;
        const activateId = parent?.id ?? p.id;
        const group = p.sites.length > 0 ? [p, ...p.sites] : [];
        return (
        <li key={p.id}>
        <div className="flex items-stretch">
          <Link to="/projects/$id" params={{ id: p.id }} className="flex-1 min-w-0 flex items-center justify-between px-4 py-3.5 hover:bg-surface transition-colors">
            <div className="min-w-0">
              <div className="font-medium flex items-center gap-2">
                {p.name}
                {status === "active" ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-success">
                    <CheckCircle2 className="h-3 w-3" /> Aktiv{group.length > 0 && ` · ${sitesLabel(group.length)}`}
                  </span>
                ) : status === "pending" && futureStartDate(p.start_date) ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                    Startar {formatSvDate(futureStartDate(p.start_date)!)} · Förbered inför start
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                    <AlertCircle className="h-3 w-3" /> {status === "pending" ? "Ej aktiverat" : "Avslutat"}{group.length > 0 && ` · ${sitesLabel(group.length)}`}
                  </span>
                )}
              </div>
              {p.address && (
                <div className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                  <MapPin className="h-3.5 w-3.5" />{p.address}
                </div>
              )}
              {parent && (
                <div className="text-xs text-muted-foreground mt-1">Ingår i abonnemanget för {parent.name}</div>
              )}
              {status === "pending" && futureStartDate(p.start_date) && (
                <div className="text-xs text-muted-foreground mt-1">Skriv ut QR-kod och gör klart inställningarna. Månadsperioden börjar räknas först vid start.</div>
              )}
            </div>
            {status === "active" && <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />}
          </Link>
          {status !== "active" && !nativeApp && (
            <div className="flex items-center pr-3 pl-1 shrink-0">
              <CtaPill
                to="/projects/$id"
                params={{ id: activateId }}
                search={{ activate: "1" }}
                size="sm"
                className={status === "pending" ? "activate-pulse" : undefined}
                leftIcon={<Zap className="h-3.5 w-3.5" />}
              >
                {status === "pending" ? (futureStartDate(p.start_date) ? "Aktivera & förbered" : "Aktivera") : "Aktivera igen"}
              </CtaPill>
            </div>
          )}
        </div>
        {group.length > 0 && (
          <div className="flex flex-wrap gap-1.5 px-4 pb-3 -mt-1">
            {group.map((s) => (
              <Link
                key={s.id}
                to="/projects/$id"
                params={{ id: s.id }}
                className="inline-flex max-w-full items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-xs text-foreground hover:bg-surface"
              >
                <MapPin className="h-3 w-3 shrink-0 text-muted-foreground" />
                <span className="truncate max-w-[180px]">{s.name}</span>
              </Link>
            ))}
          </div>
        )}
        </li>
        );
      })}
    </ul>
  );
}

/** Byggliggaren: fälten ligger kvar i formuläret (och sparas) även när de är infällda. */
function MoreFields({ wrap, open, className, children }: { wrap: boolean; open: boolean; className: string; children: ReactNode }) {
  if (!wrap) return <>{children}</>;
  return <div className={open ? className : "hidden"}>{children}</div>;
}

function Field({ name, label, type = "text", required, disabled, placeholder, defaultValue, labelAction }: { name: string; label: string; type?: string; required?: boolean; disabled?: boolean; placeholder?: string; defaultValue?: string; labelAction?: ReactNode }) {
  return (
    <div className="min-w-0 space-y-1">
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={name} className="text-xs text-muted-foreground">{label}{required && " *"}</Label>
        {labelAction}
      </div>
      <Input
        id={name}
        name={name}
        type={type}
        required={required}
        disabled={disabled}
        placeholder={placeholder}
        defaultValue={defaultValue}
        className="h-9 w-full min-w-0 max-w-full appearance-none text-base md:text-sm"
      />
    </div>
  );
}

