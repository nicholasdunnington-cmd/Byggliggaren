import { createFileRoute, Outlet, useParams, redirect, useSearch, useNavigate, useRouterState, Link } from "@tanstack/react-router";
import { getSiteBrand } from "@/lib/site-brand";
import { trackProjectPurchase } from "@/lib/gtag";
import { hasWorkshopFreeMonth } from "@/lib/workshop-free-month";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { rememberProject } from "@/lib/app-shortcuts";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ProjectTabs } from "@/components/ProjectTabs";
import { AppNotice } from "@/components/AppNotice";
import { fetchProject, fetchProjects, fetchCheckIns } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { CtaPill } from "@/components/CtaPill";
import { needsSkvDeregistration } from "@/lib/skv-deregistration";
import { SkvDeregisterNote } from "@/components/SkvDeregisterNote";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { StripeEmbeddedCheckoutForm } from "@/components/StripeEmbeddedCheckout";
import { CouponBox } from "@/components/CouponBox";
import { PaymentTestModeBanner } from "@/components/PaymentTestModeBanner";
import { Settings, Loader2, PowerOff, Trash2, MapPin, Plus, ArrowLeft, ChevronDown, UserPlus, X } from "lucide-react";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { groupSites, RESTAURANT_SITES_PER_SUBSCRIPTION, siteGroupOf } from "@/lib/restaurant-sites";
import { canStartRestaurantTrial } from "@/lib/restaurant-features";
import { RestaurantTrialStart } from "@/components/personalloggen/RestaurantAppOverview";
import { toast } from "sonner";
import {
  createBillingPortalSession,
  reactivateProjectSubscription,
  cancelProjectSubscription,
  syncProjectReceiptAfterCheckout,
} from "@/utils/payments.functions";
import { getStripeEnvironment } from "@/lib/stripe";
import { logProjectVisit } from "@/lib/project-logins.functions";
import { ADDON_NET_PRICE_LABEL, addonFirstChargeDate, formatSwedishDate } from "@/lib/addon-trial";
import { Checkbox } from "@/components/ui/checkbox";
import { readAppMode, useAppMode } from "@/lib/app-mode";
import { appNotActivatedText } from "@/lib/app-identity";
import { activationPrice, canBundleAddon, readAddonChoice, rememberAddonChoice } from "@/lib/addon-bundle";
import { CONSTRUCTION_ADDON_NAME, CONSTRUCTION_ADDON_NET } from "@/lib/construction-addon";
import { shouldShowColleaguePrompt } from "@/lib/project-start";
import { projectDeleteConfirmed } from "@/lib/project-deletion";


type Search = { checkout?: string; activate?: string };

export const Route = createFileRoute("/projects/$id")({
  // Existing project session guard uses browser storage; never run it during SSR.
  ssr: false,
  validateSearch: (s: Record<string, unknown>): Search => ({
    checkout: typeof s.checkout === "string" ? s.checkout : undefined,
    activate: typeof s.activate === "string" ? s.activate : undefined,
  }),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/login" });
  },
  head: () => ({ meta: [
    { title: "Projekt och abonnemang – Byggliggaren" },
    { name: "description", content: "Hantera projektets personalliggare och abonnemang." },
    { property: "og:title", content: "Projekt och abonnemang – Byggliggaren" },
    { property: "og:description", content: "Hantera projektets personalliggare och abonnemang." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: ProjectLayout,
});

const CANCEL_REASON_OPTIONS: { value: string; label: string }[] = [
  { value: "project_completed", label: "Projektet är färdigställt" },
  { value: "not_needed", label: "Behöver inte personalliggare just nu" },
  { value: "service_issues", label: "Problem med tjänsten" },
  { value: "too_expensive", label: "För dyrt" },
  { value: "missing_feature", label: "Saknar en viktig funktion" },
  { value: "switched_provider", label: "Byter till en annan leverantör" },
  { value: "other", label: "Annan orsak" },
];

function ProjectLayout() {
  const { id } = useParams({ from: "/projects/$id" });
  // Genvägarna på appikonen (QR-kod, egenkontroll) öppnar det senast besökta projektet.
  useEffect(() => { rememberProject(id); }, [id]);
  const search = useSearch({ from: "/projects/$id" });
  const navigate = useNavigate();
  const qc = useQueryClient();
  const syncReceiptAfterCheckout = useServerFn(syncProjectReceiptAfterCheckout);
  const recordVisit = useServerFn(logProjectVisit);
  const { data: project, isError: projectMissing } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id), retry: false });
  const workshopFree = hasWorkshopFreeMonth({ site_brand: getSiteBrand(), industry: project?.industry ?? null });
  // Projekt från den andra sajten (eller borttagna) ska inte gå att öppna här.
  useEffect(() => {
    if (projectMissing) navigate({ to: "/projekt", replace: true });
  }, [projectMissing, navigate]);

  // Track project visit (deduped server-side to once per 30 min per user)
  useEffect(() => {
    recordVisit({ data: { projectId: id } }).catch(() => {});
  }, [id, recordVisit]);

  const { data: projects } = useQuery({ queryKey: ["projects"], queryFn: fetchProjects });
  // Restaurangboken: extra verksamhetsställen följer huvudverksamhetens abonnemang.
  const parentId = project?.parent_project_id ?? null;
  const parentSite = parentId ? projects?.find((p) => p.id === parentId) ?? null : null;
  const childSites = projects?.filter((p) => p.parent_project_id === id) ?? [];
  // Väljaren överst visar en knapp per abonnemang; ställena i abonnemanget visas i en egen rad.
  const projectGroups = groupSites(projects ?? []);
  const siteGroup = siteGroupOf(projects ?? [], id);
  const isRestaurant = (project as { site_brand?: string } | undefined)?.site_brand === "personalloggen";
  // Ett ställe per abonnemang: raden med ställen visas bara för äldre verksamheter som redan har kopplade ställen.
  const showSitePicker = isRestaurant && siteGroup.length > 1;
  // På översikten ligger aktiveringen som steg 2 i "Kom igång"-guiden, så den stora rutan döljs där.
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const onOverview = pathname.replace(/\/$/, "") === `/projects/${id}`;
  // QR-skylten har en egen aktiveringsruta, och sidhuvudet ska aldrig följa med på utskriften.
  const onPrint = pathname.replace(/\/$/, "") === `/projects/${id}/print`;
  const guideBrand = getSiteBrand() === "byggliggaren" && (project as { site_brand?: string } | undefined)?.site_brand !== "pizza" && (project as { site_brand?: string } | undefined)?.site_brand !== "personalloggen";
  // Restaurangbokens kom igång-guide har ett eget aktiveringssteg, så den stora rutan döljs medan guiden visas.
  const restaurantGuide = isRestaurant && getSiteBrand() === "personalloggen";
  const { data: guideCheckIns } = useQuery({ queryKey: ["checkins", id], queryFn: () => fetchCheckIns(id), enabled: (guideBrand || restaurantGuide) && onOverview });
  const [guideDismissed, setGuideDismissed] = useState(true);
  useEffect(() => {
    const key = `byggliggaren:quickstart-dismissed:${id}`;
    const read = () => { try { setGuideDismissed(window.localStorage.getItem(key) === "1"); } catch { setGuideDismissed(false); } };
    read();
    window.addEventListener("byggliggaren:quickstart-dismissed", read);
    return () => window.removeEventListener("byggliggaren:quickstart-dismissed", read);
  }, [id]);
  const activationInGuide = (guideBrand || restaurantGuide) && onOverview && guideCheckIns?.length === 0 && !guideDismissed;
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  // I appskalet visas aldrig aktivering, priser eller köp – bara neutral information.
  const nativeApp = useAppMode().native;
  const [coupon, setCoupon] = useState<{ code: string; percent: number; trialDays?: number; addonNet?: number } | null>(null);
  const [waitingForActivation, setWaitingForActivation] = useState(false);
  const [colleaguePromptProjectId, setColleaguePromptProjectId] = useState<string | null>(null);
  const { data: me } = useQuery({
    queryKey: ["me"],
    queryFn: async () => (await supabase.auth.getUser()).data.user,
  });
  const [portalLoading, setPortalLoading] = useState(false);
  const [reactivating, setReactivating] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelReasonNote, setCancelReasonNote] = useState("");

  const [addonOfferOpen, setAddonOfferOpen] = useState(false);
  // Tillägget i samma betalning: valet från "Nytt projekt" följer med hit.
  const [withAddon, setWithAddon] = useState(false);
  useEffect(() => { setWithAddon(readAddonChoice(id)); }, [id]);
  const addonSelectable = !workshopFree && canBundleAddon({ site_brand: getSiteBrand(), industry: project?.industry ?? null, documents_addon_active: project?.documents_addon_active ?? null, documents_addon_subscription_id: project?.documents_addon_subscription_id ?? null });
  const bundle = withAddon && addonSelectable;
  const price = activationPrice(bundle, coupon?.addonNet);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleteStep, setDeleteStep] = useState<1 | 2>(1);
  const [deleteExportAcknowledged, setDeleteExportAcknowledged] = useState(false);
  const deleteConfirmed = projectDeleteConfirmed({ construction: guideBrand, step: deleteStep, exportAcknowledged: deleteExportAcknowledged, text: deleteConfirmText });
  function resetDeleteConfirmation() {
    setDeleteStep(1);
    setDeleteExportAcknowledged(false);
    setDeleteConfirmText("");
  }

  // Poll for activation after Stripe checkout returns
  useEffect(() => {
    if (search.checkout !== "success") return;
    setWaitingForActivation(true);
    let attempts = 0;
    const maxAttempts = 20; // 30s @ 1.5s
    let receiptSynced = false;
    let projectActivated = false;
    const interval = setInterval(async () => {
      attempts++;
      try {
        const syncResult = await syncReceiptAfterCheckout({
          data: { projectId: id, environment: getStripeEnvironment() },
        });
        receiptSynced = syncResult?.synced === true;
        if (syncResult?.synced === true && syncResult.source === "invoice") {
          void trackProjectPurchase(syncResult);
        }
        if (receiptSynced) {
          await qc.invalidateQueries({ queryKey: ["receipts"] });
        }
      } catch {
      }

      try {
        const fresh = await qc.fetchQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });
        projectActivated = Boolean(fresh?.active);
      } catch {
      }

      if (projectActivated && receiptSynced) {
        clearInterval(interval);
        setWaitingForActivation(false);
        toast.success("Projektet är aktiverat!");
        if (getSiteBrand() === "byggliggaren") setColleaguePromptProjectId(id);
        // Erbjud tillägget bara om det inte redan köptes i samma betalning.
        const boughtTogether = readAddonChoice(id);
        rememberAddonChoice(id, false);
        if (getSiteBrand() === "byggliggaren" && !boughtTogether) setAddonOfferOpen(true);
      } else if (attempts >= maxAttempts) {
        clearInterval(interval);
        setWaitingForActivation(false);
        toast.message("Betalningen bearbetas fortfarande – ladda om sidan om en stund.");
      }
    }, 1500);
    return () => clearInterval(interval);
  }, [search.checkout, id, qc]);

  // Auto-open checkout when navigated with ?activate=1
  useEffect(() => {
    if (search.activate === "1" && project && (!project.active || (project.site_brand === "personalloggen" && !!project.restaurant_trial_end && !project.stripe_subscription_id))) {
      if (project.parent_project_id) {
        navigate({ to: "/projects/$id", params: { id: project.parent_project_id }, search: { activate: "1" }, replace: true });
        return;
      }
      if (!readAppMode().native) setCheckoutOpen(true);
      navigate({ to: "/projects/$id", params: { id }, search: {}, replace: true });
    }
  }, [search.activate, project, id, navigate]);

  async function openPortal() {
    if (portalLoading || readAppMode().native) return;
    setPortalLoading(true);
    try {
      const url = await createBillingPortalSession({
        data: { projectId: id, returnUrl: window.location.href, environment: getStripeEnvironment() },
      });
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (e: any) {
      toast.error(e?.message ?? "Kunde inte öppna portalen");
    } finally {
      setPortalLoading(false);
    }
  }

  async function onReactivate() {
    if (reactivating || readAppMode().native) return;
    setReactivating(true);
    try {
      await reactivateProjectSubscription({
        data: { projectId: id, environment: getStripeEnvironment() },
      });
      toast.success("Prenumerationen fortsätter löpa.");
      await qc.invalidateQueries({ queryKey: ["project", id] });
    } catch (e: any) {
      toast.error(e?.message ?? "Kunde inte återaktivera");
    } finally {
      setReactivating(false);
    }
  }

  async function onCancel() {
    if (cancelling) return;
    setCancelling(true);
    try {
      const res = await cancelProjectSubscription({
        data: {
          projectId: id,
          environment: getStripeEnvironment(),
          reason: cancelReason || undefined,
          reasonNote: cancelReasonNote.trim() || undefined,
        },
      });

      if ("error" in res) throw new Error(res.error);
      const date = res.cancelAt ? new Date(res.cancelAt).toLocaleDateString("sv-SE") : null;
      toast.success(
        date
          ? `Projektet avslutas ${date}. Ingen ytterligare debitering görs.`
          : "Projektet kommer avslutas vid periodens slut.",
      );
      setCancelOpen(false);
      await qc.invalidateQueries({ queryKey: ["project", id] });
    } catch (e: any) {
      toast.error(e?.message ?? "Kunde inte inaktivera projektet");
    } finally {
      setCancelling(false);
    }
  }

  async function onDelete() {
    if (deleting) return;
    if (project?.active) {
      toast.error("Inaktivera projektet först innan du tar bort det.");
      return;
    }
    if (!deleteConfirmed) {
      toast.error(guideBrand ? "Gå igenom båda bekräftelsestegen innan du raderar projektet." : 'Skriv "TA BORT" för att bekräfta.');
      return;
    }
    setDeleting(true);
    try {
      const { error } = await supabase.from("projects").delete().eq("id", id);
      if (error) throw error;
      toast.success("Projektet har tagits bort.");
      setDeleteOpen(false);
      await qc.invalidateQueries({ queryKey: ["projects"] });
      navigate({ to: "/projekt" });
    } catch (e: any) {
      toast.error(e?.message ?? "Kunde inte ta bort projektet");
    } finally {
      setDeleting(false);
    }
  }



  const cancelDate = project?.current_period_end
    ? new Date(project.current_period_end).toLocaleDateString("sv-SE")
    : null;

  return (
    <AppShell venueName={project?.name ?? "…"}>
      <div className={onPrint ? "no-print" : "contents"}>
      <PaymentTestModeBanner />

      {!nativeApp && <Link to="/projekt" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> Alla projekt
      </Link>}

      {/* Appen visar namnet vid tillbakalänken; översikten har sitt verksamhetskort. */}
      {!(nativeApp && (restaurantGuide || (getSiteBrand() === "byggliggaren" && !onOverview))) && <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          {projectGroups.length > 1 && !isRestaurant && !nativeApp ? (
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger className="flex max-w-full items-center gap-1.5 rounded-md text-left hover:opacity-80" aria-label="Byt projekt">
                <h1 className="text-2xl font-semibold truncate">{project?.name ?? "…"}</h1>
                <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-64 max-w-[calc(100vw-32px)]">
                {projectGroups.map((p) => {
                  const isCurrent = p.id === id || p.sites.some((s) => s.id === id);
                  return (
                    <DropdownMenuItem key={p.id} disabled={isCurrent} onSelect={() => navigate({ to: "/projects/$id", params: { id: p.id } })} className="gap-2">
                      <span className={"h-1.5 w-1.5 shrink-0 rounded-full " + (p.active ? "bg-success" : "bg-muted-foreground/50")} />
                      <span className={"truncate " + (isCurrent ? "font-medium" : "")}>{p.name}</span>
                    </DropdownMenuItem>
                  );
                })}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => navigate({ to: "/projekt" })} className="gap-2">
                  <Plus className="h-3.5 w-3.5" /> Nytt projekt
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <h1 className="text-2xl font-semibold truncate">{project?.name ?? "…"}</h1>
          )}
          {project?.address && <p className="text-sm text-muted-foreground mt-0.5 truncate">{project.address}</p>}
          {showSitePicker && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5" aria-label="Verksamhetsställen">
              {siteGroup.map((s) => {
                const current = s.id === id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => !current && navigate({ to: "/projects/$id", params: { id: s.id } })}
                    aria-current={current ? "page" : undefined}
                    className={
                      "inline-flex max-w-full items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors " +
                      (current ? "border-foreground bg-foreground text-background cursor-default" : "border-border bg-background text-foreground hover:bg-muted")
                    }
                  >
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span className="truncate max-w-[160px]">{s.name}</span>
                  </button>
                );
              })}
              {siteGroup.length < RESTAURANT_SITES_PER_SUBSCRIPTION && (
                <button
                  type="button"
                  onClick={() => navigate({ to: "/projekt", search: { stalle: siteGroup[0].id } })}
                  className="inline-flex items-center gap-1 rounded-full border border-dashed border-border px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted"
                >
                  <Plus className="h-3 w-3" /> Nytt ställe
                </button>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {!nativeApp && project?.active && !project.cancel_at_period_end && !parentId && (!project.restaurant_trial_end || !!project.stripe_subscription_id) && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCancelOpen(true)}
              aria-label="Inaktivera projekt"
              title="Inaktivera projekt"
            >
              <PowerOff className="h-4 w-4" />
            </Button>
          )}
          {!nativeApp && project?.active && !parentId && (!project.restaurant_trial_end || !!project.stripe_customer_id) && (
            <Button
              variant="ghost"
              size="icon"
              onClick={openPortal}
              disabled={portalLoading}
              aria-label="Hantera prenumeration"
              title="Hantera prenumeration"
            >
              {portalLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Settings className="h-4 w-4" />}
            </Button>
          )}
          {project && !project.active && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => { resetDeleteConfirmation(); setDeleteOpen(true); }}
              aria-label="Ta bort projekt"
              title="Ta bort projekt"
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>}


      {waitingForActivation && (
        <div className="mb-6 border border-border bg-surface rounded-md p-4 flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          <div>
            <div className="font-medium">Bearbetar betalning…</div>
            <p className="text-sm text-muted-foreground mt-0.5">Projektet aktiveras inom några sekunder.</p>
          </div>
        </div>
      )}

      {guideBrand && shouldShowColleaguePrompt({ brand: getSiteBrand(), onOverview, active: !!project?.active, isOwner: !!me && me.id === project?.owner_id, projectId: id, confirmedProjectId: colleaguePromptProjectId }) && (
        <div className="mb-4 flex items-start gap-2 border-b border-border pb-3 print:hidden">
          <UserPlus className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted-foreground">Ska en kollega också administrera projektet?</p>
            <Button variant="link" size="sm" className="h-auto px-0 py-1 text-xs" asChild>
              <Link to="/projects/$id/access" params={{ id }} onClick={() => setColleaguePromptProjectId(null)}>Bjud in kollega</Link>
            </Button>
          </div>
          <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" aria-label="Dölj kollegapåminnelse" onClick={() => setColleaguePromptProjectId(null)}>
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      {parentId && project && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-md border border-border bg-surface px-3 py-2">
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Följer abonnemanget för {parentSite?.name ?? "huvudverksamheten"}.</span>{" "}
            {project.active ? "Stället är aktivt så länge abonnemanget är aktivt." : "Stället aktiveras automatiskt när huvudverksamheten aktiveras."}
          </p>
{!nativeApp && (<CtaPill to="/projects/$id" params={{ id: parentId }} search={project.active ? {} : { activate: "1" }} size="sm" className="shrink-0">
            {project.active ? "Visa abonnemang" : "Aktivera"}
          </CtaPill>)}
        </div>
      )}

      {project && project.active && project.cancel_at_period_end && cancelDate && !parentId && (
        <div className="construction-project-status mb-4 flex items-center justify-between gap-3 rounded-md border border-border bg-surface px-3 py-1.5">
          <p className="text-sm text-muted-foreground truncate">
            <span className="font-medium text-foreground">Uppsagt</span> · Aktivt t.o.m. {cancelDate}
          </p>
          {!nativeApp && <Button variant="outline" size="sm" className="h-7 shrink-0 px-2.5 text-xs" onClick={onReactivate} disabled={reactivating}>
            {reactivating && <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />}
            Återaktivera
          </Button>}
        </div>
      )}

      {nativeApp && project && !project.active && !parentId && (canStartRestaurantTrial(project, me?.id)
        ? <RestaurantTrialStart projectId={id} />
        : <AppNotice title="Inte aktiverat" className="mb-3">{appNotActivatedText(getSiteBrand())}</AppNotice>
      )}
      {!nativeApp && project && !project.active && !parentId && !waitingForActivation && !activationInGuide && !onOverview && !(onPrint && guideBrand) && (() => {
        const startMs = project.start_date ? new Date(`${project.start_date}T00:00:00Z`).getTime() : NaN;
        const deferred = Number.isFinite(startMs) && startMs > Date.now();
        const label = deferred ? new Date(startMs).toLocaleDateString("sv-SE", { day: "numeric", month: "long" }) : null;
        return (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-md border border-border bg-surface px-3 py-2">
            <p className="text-sm text-muted-foreground line-clamp-2">
              <span className="font-medium text-foreground">{project.restaurant_trial_end ? "Verksamheten är inte aktiv." : "Projektet är inte aktiverat."}</span>{" "}
              {project.restaurant_trial_end ? "Förläng för fortsatt incheckning. Historiken finns kvar." : label ? `Aktivera nu – incheckning och betald period börjar ${label}.` : "Incheckning öppnar när projektet är aktiverat."}
            </p>
            <CtaPill onClick={() => setCheckoutOpen(true)} size="sm" className="shrink-0">{project.restaurant_trial_end ? "Förläng verksamheten" : "Aktivera"}</CtaPill>
          </div>
        );
      })()}
      {!nativeApp && project && !project.active && !parentId && !waitingForActivation && !activationInGuide && onOverview && (() => {
        const startMs = project.start_date ? new Date(`${project.start_date}T00:00:00Z`).getTime() : NaN;
        const deferredStart = Number.isFinite(startMs) && startMs > Date.now();
        const startLabel = deferredStart
          ? new Date(startMs).toLocaleDateString("sv-SE")
          : null;
        const onStartDateChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
          const value = e.target.value || null;
          const { error } = await supabase.from("projects").update({ start_date: value }).eq("id", id);
          if (error) return toast.error(error.message);
          toast.success("Startdatum uppdaterat");
          qc.invalidateQueries({ queryKey: ["project", id] });
        };
        const isBygg = getSiteBrand() === "byggliggaren";
        const startDateObj = deferredStart ? new Date(startMs) : null;
        const prettyStart = startDateObj ? startDateObj.toLocaleDateString("sv-SE", { day: "numeric", month: "long" }) : "";
        const prettyRenewal = startDateObj ? new Date(startMs + 30 * 86_400_000).toLocaleDateString("sv-SE", { day: "numeric", month: "long" }) : "";
        if (getSiteBrand() === "personalloggen" && project.restaurant_trial_end) return (
          <div className="mb-6 rounded-md border border-border bg-surface p-4">
            <p className="font-medium">Provmånaden är avslutad</p>
            <p className="mt-1 text-sm text-muted-foreground">Förläng verksamheten för 849 kr/mån exkl. moms. Historiken finns kvar.</p>
            <CtaPill onClick={() => setCheckoutOpen(true)} size="sm" className="mt-3">Förläng verksamheten</CtaPill>
          </div>
        );
        if (deferredStart) return (
        <div className="mb-6 border border-primary/30 bg-primary/5 rounded-md p-4 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <div className="font-semibold">Förbered {isBygg ? "projektet inför byggstart" : "verksamheten inför start"} den {prettyStart}</div>
              <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground list-disc pl-5">
                <li><span className="text-foreground font-medium">Gör klart allt redan nu:</span> aktivera för att skriva ut QR-skylten, lägga till {isBygg ? "företag och personer" : "personal"} och göra inställningar.</li>
                <li><span className="text-foreground font-medium">Du betalar bara för aktiv tid:</span> {isBygg && !workshopFree ? "den betalda månaden" : "gratismånaden"} börjar räknas först på startdatumet {prettyStart}. Tiden fram till dess kostar inget extra.</li>
                <li><span className="text-foreground font-medium">Klart från dag 1:</span> allt är redo när första personen checkar in.</li>
              </ul>
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              <CtaPill onClick={() => setCheckoutOpen(true)} size="sm" className="activate-pulse">Aktivera &amp; förbered</CtaPill>
              <p className="text-xs text-muted-foreground text-right max-w-[17rem]">
                {isBygg && !workshopFree
                  ? `373,75 kr inkl. moms dras idag. Nästa dragning sker först ${prettyRenewal}.`
                  : `0 kr idag. Första dragningen sker först ${prettyRenewal}.`} Inloggning krävs. Avsluta när du vill.
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-2 border-t border-border/60">
            <label htmlFor="inline-start-date" className="text-xs text-muted-foreground whitespace-nowrap">Justera startdatum:</label>
            <input id="inline-start-date" type="date" defaultValue={project.start_date ?? ""} onChange={onStartDateChange} className="h-8 px-2 text-sm border border-border rounded-sm bg-background" />
          </div>
        </div>
        );
        return (
        <div className="mb-6 border border-border bg-surface rounded-md p-4 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="font-medium">{getSiteBrand() === "personalloggen" ? "Aktivera verksamheten – första månaden gratis, sedan 849 kr/mån exkl. moms" : getSiteBrand() === "pizza" ? "Aktivera verksamheten – första månaden gratis, sedan 299 kr/mån exkl. moms" : workshopFree ? "Aktivera verkstaden – första månaden gratis, sedan 299 kr/mån exkl. moms" : `Aktivera projektet – ${price.netLabel} (${price.grossLabel})`}</div>
              {getSiteBrand() === "personalloggen" && (
                <p className="text-sm text-muted-foreground mt-0.5">
                  {childSites.length > 0
                    ? `Aktiveringen gäller även ${childSites.map((c) => c.name).join(" och ")} .`
                    : "Priset gäller per verksamhetsställe."}
                </p>
              )}
              <p className="text-sm text-muted-foreground mt-0.5">
                {getSiteBrand() !== "byggliggaren" || workshopFree ? "Incheckning via QR är pausad tills verksamheten är aktiv. Första månaden är gratis – kortet sparas men inget dras förrän efter 30 dagar." : "Incheckning via QR är pausad tills projektet är aktivt."} Betalningen förnyas
                automatiskt varje månad tills du avaktiverar projektet eller slutdatumet passeras.
                Nytt kvitto och faktura skapas automatiskt vid varje förnyelse.
              </p>

            </div>
            <div className="flex flex-col items-end gap-1">
              <CtaPill onClick={() => setCheckoutOpen(true)} size="sm" className="activate-pulse">{getSiteBrand() !== "byggliggaren" || workshopFree ? "Starta gratis månad" : "Aktivera projekt"}</CtaPill>
              {getSiteBrand() === "personalloggen" ? (
                <p className="text-xs text-muted-foreground text-right max-w-[17rem]">
                  0 kr idag. Första dragningen, 1 061,25 kr inkl. moms, sker 30 dagar efter {startLabel ? `startdatumet ${startLabel}` : "aktiveringen"}. Avsluta när du vill.
                </p>
              ) : getSiteBrand() === "pizza" || workshopFree ? (
                <p className="text-xs text-muted-foreground text-right max-w-[17rem]">
                  0 kr idag. Första dragningen, 373,75 kr inkl. moms, sker 30 dagar efter {startLabel ? `startdatumet ${startLabel}` : "aktiveringen"}. Avsluta när du vill.
                </p>
              ) : startLabel ? (
                <p className="text-xs text-muted-foreground text-right max-w-[17rem]">
                  Du betalar {price.grossLabel} direkt idag. Nästa dragning sker 30 dagar efter startdatumet {startLabel}.
                </p>
              ) : (
                <p className="text-xs text-muted-foreground text-right max-w-[17rem]">
                  Du betalar {price.grossLabel} direkt idag. Nästa förnyelse sker månadsvis från aktiveringsdagen.
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-2 border-t border-border/60">
            <label htmlFor="inline-start-date" className="text-xs text-muted-foreground whitespace-nowrap">
              Justera startdatum (går att sätta bakåt i tiden):
            </label>
            <input
              id="inline-start-date"
              type="date"
              defaultValue={project.start_date ?? ""}
              onChange={onStartDateChange}
              className="h-8 px-2 text-sm border border-border rounded-sm bg-background"
            />
          </div>
        </div>
        );
      })()}

      <Dialog open={checkoutOpen && !nativeApp} onOpenChange={setCheckoutOpen}>
        <DialogContent className="max-w-2xl p-0 overflow-hidden flex flex-col max-h-[90vh]">
          <DialogHeader className="px-6 pt-6 shrink-0">
            <DialogTitle>{getSiteBrand() === "personalloggen" ? project?.restaurant_trial_end ? "Förläng verksamhet – 849 kr/mån exkl. moms (1 061,25 kr inkl. moms)" : "Aktivera verksamhet – första månaden gratis, sedan 849 kr/mån exkl. moms (1 061,25 kr inkl. moms)" : getSiteBrand() === "pizza" ? "Aktivera verksamhet – första månaden gratis, sedan 299 kr/mån exkl. moms" : workshopFree ? "Aktivera verkstad – första månaden gratis, sedan 299 kr/mån exkl. moms (373,75 kr inkl. moms)" : bundle ? `Aktivera projekt med tillägg – ${price.netLabel} (${price.grossLabel})` : "Aktivera projekt – 299 kr/mån exkl. moms (373,75 kr inkl. moms)"}</DialogTitle>
          </DialogHeader>
          <div className="p-4 overflow-y-auto overscroll-contain flex-1">
            {addonSelectable && (
              <label className="mb-3 flex items-start gap-2.5 rounded-md border border-border bg-surface p-3 cursor-pointer">
                <Checkbox
                  className="mt-0.5"
                  checked={withAddon}
                  onCheckedChange={(v: boolean | "indeterminate") => { setWithAddon(v === true); rememberAddonChoice(id, v === true); }}
                />
                <span className="text-sm leading-snug">
                  <span className="font-medium">Lägg till {CONSTRUCTION_ADDON_NAME} – {coupon?.addonNet || CONSTRUCTION_ADDON_NET} kr/mån exkl. moms</span>
                  <span className="block text-xs text-muted-foreground mt-0.5">
                    Valfritt tillägg med arbetsmiljöplan, dokument och daglig entreprenaddagbok. Betalas direkt i samma betalning och visas som egen rad på fakturan. Kan sägas upp separat.
                  </span>
                </span>
              </label>
            )}
            {checkoutOpen && (
              <StripeEmbeddedCheckoutForm
                key={`${coupon?.code ?? "no-coupon"}-${bundle ? "addon" : "plain"}`}
                withAddon={bundle}
                priceId={getSiteBrand() === "personalloggen" ? "personalloggen_verksamhet_monthly" : "byggliggaren_project_monthly"}
                projectId={id}
                couponCode={coupon?.code}
              />
            )}
          </div>
          <div className="px-6 pb-6 pt-2 shrink-0 border-t border-border/60">
            <CouponBox applied={coupon} onApply={setCoupon} />
            {coupon?.addonNet && !bundle ? <p className="mt-1.5 text-xs text-muted-foreground">Koden gäller tillägget. {addonSelectable ? "Kryssa i tillägget ovan för att använda den." : "Ange den när du lägger till tillägget i projektet."}</p> : null}
          </div>
        </DialogContent>
      </Dialog>




      <Dialog open={addonOfferOpen && !nativeApp} onOpenChange={setAddonOfferOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Arbetsmiljöplan och entreprenaddagbok i samma tillägg</DialogTitle>
            <DialogDescription className="pt-2 space-y-2">
              <span className="block">
                Personalliggaren är aktiverad. Med tillägget Arbetsmiljö &amp; Entreprenaddagbok godkänner alla
                arbetsmiljöplanen i samma QR-kod innan de checkar in, och du samlar F-skattebevis och
                riskbedömningar på ett ställe. Entreprenaddagbok med närvaro, bilder och PDF ingår också.
              </span>
              <span className="block">
                Gratis i 14 dagar. Första dragningen ({ADDON_NET_PRICE_LABEL}) sker tidigast{" "}
                <span className="font-medium text-foreground">{formatSwedishDate(addonFirstChargeDate())}</span>.
                Säg upp med ett klick under Arbetsmiljö &amp; Entreprenaddagbok innan dess så dras inget. Du får ett
                påminnelsemejl några dagar innan provperioden tar slut.
              </span>
              <span className="block">Tillägget är ett eget abonnemang och påverkar inte personalliggaren du nyss aktiverade.</span>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" onClick={() => setAddonOfferOpen(false)}>Inte nu</Button>
            <Button asChild onClick={() => setAddonOfferOpen(false)}>
              <Link to="/projects/$id/dokument" params={{ id }}>Testa gratis i 14 dagar</Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Inaktivera projekt?</DialogTitle>
            <DialogDescription className="pt-2 space-y-2">
              <span className="block">
                Projektet kommer fortsätta vara aktivt fram till slutet av innevarande
                betalperiod{cancelDate ? <> (<span className="font-medium text-foreground">{cancelDate}</span>)</> : null}.
              </span>
              <span className="block">
                <span className="font-medium text-foreground">Ingen ytterligare debitering</span> görs för detta projekt.
                Personalliggarens data och historik finns kvar och du kan när som helst återaktivera projektet.
              </span>
              {(project?.documents_addon_subscription_id || project?.documents_addon_active) && (
                <span className="block">Även tillägget Arbetsmiljö &amp; Entreprenaddagbok sägs upp vid tilläggets periodslut. Dokumenten kan laddas ner i 30 dagar efter avslut.</span>
              )}
              {needsSkvDeregistration({ site_brand: getSiteBrand(), industry: project?.industry ?? null }) && <SkvDeregisterNote />}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <p className="text-sm font-medium">Varför avslutar du projektet?</p>
            <div className="space-y-1.5">
              {CANCEL_REASON_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className={
                    "flex items-center gap-2.5 rounded-md border px-3 py-2 text-sm cursor-pointer transition-colors " +
                    (cancelReason === opt.value ? "border-primary bg-primary/5" : "border-border hover:bg-muted")
                  }
                >
                  <input
                    type="radio"
                    name="cancel-reason"
                    value={opt.value}
                    checked={cancelReason === opt.value}
                    onChange={() => setCancelReason(opt.value)}
                    className="accent-primary"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
            <textarea
              value={cancelReasonNote}
              onChange={(e) => setCancelReasonNote(e.target.value)}
              rows={2}
              maxLength={500}
              placeholder="Vill du berätta mer? (frivilligt)"
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" onClick={() => setCancelOpen(false)} disabled={cancelling}>
              Avbryt
            </Button>
            <Button variant="destructive" onClick={onCancel} disabled={cancelling || !cancelReason}>

              {cancelling ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <PowerOff className="h-4 w-4 mr-1.5" />}
              Inaktivera
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={(o) => { if (deleting) return; setDeleteOpen(o); if (!o) resetDeleteConfirmation(); }}>
        <DialogContent className="max-w-md max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{guideBrand ? (deleteStep === 1 ? "Spara underlag före radering" : "Bekräfta permanent radering") : "Ta bort projekt permanent?"}</DialogTitle>
            <DialogDescription className="pt-2 space-y-2">
              {guideBrand && <span className="block text-xs">Steg {deleteStep} av 2 · {project?.name}</span>}
              <span className="block">
                Detta tar bort <span className="font-medium text-foreground">{project?.name}</span> och
                <span className="font-medium text-foreground"> all tillhörande data</span> (företag, personer, in-/utcheckningar, historik). Åtgärden går inte att ångra.
              </span>
              <span className="block rounded-md border border-warning/30 bg-warning/10 p-3 text-foreground">
                <span className="font-medium">Skatteverkets krav:</span> personalliggare ska sparas i minst
                <span className="font-medium"> {getSiteBrand() === "byggliggaren" ? "2 år efter att byggarbetsplatsen färdigställts" : "2 år efter utgången av det kalenderår då uppgifterna fördes in"}</span>. Se till att du
                har exporterat och sparat SKV-fil och historik innan du raderar projektet.
              </span>
              {guideBrand && deleteStep === 2 && (
                <span className="block rounded-md border border-destructive/30 bg-destructive/10 p-3 text-foreground">
                  <span className="font-semibold">Sista bekräftelsen.</span> Projektets stämplingar, historik, dokument och protokoll raderas permanent. De kan inte återställas i appen. Dina exporterade kopior måste förvaras separat under den återstående spartiden.
                </span>
              )}
              {(!guideBrand || deleteStep === 2) && (
              <span className="block">
                Skriv <span className="font-mono font-semibold text-foreground">{guideBrand ? "RADERA PERMANENT" : "TA BORT"}</span> för att bekräfta.
              </span>
              )}
            </DialogDescription>
          </DialogHeader>
          {guideBrand && deleteStep === 1 ? (
            <label className="flex items-start gap-3 text-sm leading-relaxed cursor-pointer">
              <Checkbox className="mt-1 shrink-0" checked={deleteExportAcknowledged} onCheckedChange={(checked) => setDeleteExportAcknowledged(checked === true)} />
              <span>Jag har tagit del av Skatteverkets lagringskrav och har exporterat och sparat nödvändiga personalliggare, historik och övriga underlag separat.</span>
            </label>
          ) : (
          <label className="space-y-2 text-sm font-medium">
            <span>Bekräftelse</span>
          <input
            type="text"
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            placeholder={guideBrand ? "RADERA PERMANENT" : "TA BORT"}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            autoFocus
            disabled={deleting}
          />
          </label>
          )}
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" onClick={() => setDeleteOpen(false)} disabled={deleting}>
              Avbryt
            </Button>
            {guideBrand && deleteStep === 2 && (
              <Button variant="outline" disabled={deleting} onClick={() => { setDeleteConfirmText(""); setDeleteStep(1); }}>Tillbaka</Button>
            )}
            {guideBrand && deleteStep === 1 ? (
              <Button disabled={!deleteExportAcknowledged} onClick={() => { setDeleteConfirmText(""); setDeleteStep(2); }}>Fortsätt till slutbekräftelse</Button>
            ) : (
            <Button
              variant="destructive"
              onClick={onDelete}
              disabled={deleting || !deleteConfirmed}
            >
              {deleting ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Trash2 className="h-4 w-4 mr-1.5" />}
              Ta bort permanent
            </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>



      </div>
      <ProjectTabs id={id} industry={project?.industry} payroll={(project as { payroll_enabled?: boolean } | undefined)?.payroll_enabled !== false} scheduling={project?.scheduling_enabled !== false} selfcheck={(project as { selfcheck_enabled?: boolean } | undefined)?.selfcheck_enabled !== false} addonSettings={!nativeApp || project?.documents_addon_active === true} />
      <div className={nativeApp && restaurantGuide ? "restaurant-app-content" : "contents"}><Outlet /></div>
    </AppShell>
  );
}
