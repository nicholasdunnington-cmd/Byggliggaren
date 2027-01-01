import { safetyRank } from "@/lib/safety-roles";
import { ownerContactLine } from "@/lib/account-contact";
import { cleanCardNumber, requiresCardNumber, showsCardNumberField } from "@/lib/id-card-number";
import { createServerFn } from "@tanstack/react-start";
import { haversineMeters, type ProjectWithLocation } from "@/lib/location.types";
import { withinLocationRadius } from "@/lib/location-check";
import { checkinBlock, KIOSK_KEY_RE, projectCheckinMethod } from "@/lib/checkin-method";

const TOKEN_RE = /^[A-Za-z0-9_-]{8,128}$/;
const UUID_RE = /^[a-f0-9-]{36}$/;

async function getAdmin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function resolveActiveProject(token: string): Promise<ProjectWithLocation> {
  const supabase = await getAdmin();
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("qr_token", token)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Projekt hittades inte");
  return data as unknown as ProjectWithLocation;
}

async function resolveOwnerContact(project: { owner_id?: string | null; site_brand?: string | null; receipt_email?: string | null }) {
  if (!project.owner_id) return null;
  const supabase = await getAdmin();
  const { data } = await supabase
    .from("profiles")
    .select("full_name, email, contact_email")
    .eq("id", project.owner_id)
    .maybeSingle();
  if (!data) return null;
  // Pizzaregistret behåller sin tidigare kontaktrad oförändrad.
  if (project.site_brand === "pizza") {
    const name = (data.full_name || "").trim();
    const email = (data.email || "").trim();
    if (name && email) return `${name} (${email})`;
    return name || email || null;
  }
  // Dolda Apple-adresser visas aldrig för personalen; ägarens egen kontaktadress går före.
  return ownerContactLine({ fullName: data.full_name, contactEmail: data.contact_email, receiptEmail: project.receipt_email, loginEmail: data.email });
}


export const getCheckinDirectory = createServerFn({ method: "POST" })
  .inputValidator((data: { token: string; kioskKey?: string }) => {
    if (!TOKEN_RE.test(data.token)) throw new Error("Ogiltig token");
    const kioskKey = typeof data.kioskKey === "string" && KIOSK_KEY_RE.test(data.kioskKey) ? data.kioskKey : undefined;
    return { token: data.token, kioskKey };
  })
  .handler(async ({ data }) => {
    const project = await resolveActiveProject(data.token);
    const supabase = await getAdmin();
    const [{ data: employees, error: e1 }, { data: companies, error: e2 }, ownerContact] = await Promise.all([
      supabase
        .from("employees")
        .select("id, name, role, companies!inner(name, project_id)")
        .eq("companies.project_id", project.id)
        .order("name"),
      supabase
        .from("companies")
        .select("id, name")
        .eq("project_id", project.id)
        .order("name"),
      project.active ? Promise.resolve(null) : resolveOwnerContact(project as any),
    ]);
    if (e1) throw new Error(e1.message);
    if (e2) throw new Error(e2.message);
    return {
      project: {
        id: project.id,
        name: project.name,
        address: project.address,
        active: project.active,
        ownerContact,
        capture_location: project.capture_location,
        enforce_location: (project as any).enforce_location === true,
        location_radius_meters: project.location_radius_meters,
        address_lat: project.address_lat,
        address_lng: project.address_lng,
        phonebook_enabled: (project as any).phonebook_enabled === true,
        selfcheck_enabled: (project as any).site_brand === "personalloggen" && (project as any).selfcheck_enabled !== false,
        // Skyddsrond för incheckad BAS-U/skyddsombud: bara byggprojekt med aktivt tillägg.
        safety_round_enabled: (project as any).site_brand === "byggliggaren" && (project as any).documents_addon_active === true && !(project as any).documents_retention_until,
        safety_plan_required: (project as any).site_brand === "byggliggaren" && (project as any).documents_addon_active === true && (project as any).safety_plan_required === true,
        // Projektets eget krav på kortnummer vid självregistrering; av i grundutförandet.
        card_number_required: requiresCardNumber(project as any),
        // Restaurangboken: surfplatta, egen mobil eller båda. Nyckeln lämnar aldrig servern.
        checkin_method: projectCheckinMethod(project as any),
        kiosk_paired: !!data.kioskKey && data.kioskKey === (project as any).kiosk_key,
      },
      projectId: project.id,
      active: project.active,
      // Inactive (unpaid) projects do not expose their worker directory.
      employees: project.active ? employees ?? [] : [],
      companies: project.active ? companies ?? [] : [],
    };
  });

export const getProjectPhonebook = createServerFn({ method: "POST" })
  .inputValidator((data: { token: string }) => {
    if (!TOKEN_RE.test(data.token)) throw new Error("Ogiltig token");
    return data;
  })
  .handler(async ({ data }) => {
    const project = await resolveActiveProject(data.token);
    if ((project as any).phonebook_enabled !== true || !project.active) {
      return { enabled: false as const, reason: "disabled" as const, projectName: project.name, entries: [] };
    }
    const { checkedInWorker } = await import("@/lib/worker-access.server");
    if (!await checkedInWorker(project.id)) {
      return { enabled: false as const, reason: "not_checked_in" as const, projectName: project.name, entries: [] };
    }
    const supabase = await getAdmin();
    const { data: rows, error } = await supabase
      .from("employees")
      .select("id, name, role, phone, companies!inner(name, project_id)")
      .eq("companies.project_id", project.id)
      .order("name");
    if (error) throw new Error(error.message);
    return {
      enabled: true as const,
      reason: null,
      projectName: project.name,
      entries: (rows ?? []).map((r: any) => ({
        id: r.id,
        name: r.name as string,
        role: (r.role as string) || "",
        phone: (r.phone as string) || "",
        company: (r.companies?.name as string) || "",
      })).sort((a, b) => safetyRank(a.role) - safetyRank(b.role)),
    };
  });


export const getMyCheckinStatus = createServerFn({ method: "POST" })
  .inputValidator((data: { token: string; employeeId: string }) => {
    if (!TOKEN_RE.test(data.token)) throw new Error("Ogiltig token");
    if (!UUID_RE.test(data.employeeId)) throw new Error("Ogiltigt id");
    return data;
  })
  .handler(async ({ data }) => {
    const project = await resolveActiveProject(data.token);
    const supabase = await getAdmin();
    const { data: row, error } = await supabase
      .from("check_ins")
      .select("type, ts")
      .eq("employee_id", data.employeeId)
      .eq("project_id", project.id)
      .order("ts", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return row;
  });

export const recordCheckIn = createServerFn({ method: "POST" })
  .inputValidator((data: {
    token: string;
    employeeId: string;
    type: "in" | "out";
    ts?: string;
    lat?: number;
    lng?: number;
    accuracy?: number;
    kiosk?: boolean;
    kioskKey?: string;
  }) => {
    if (!TOKEN_RE.test(data.token)) throw new Error("Ogiltig token");
    if (!UUID_RE.test(data.employeeId)) throw new Error("Ogiltigt id");
    if (data.type !== "in" && data.type !== "out") throw new Error("Ogiltig typ");
    let ts: string | undefined = undefined;
    if (data.ts) {
      const parsed = Date.parse(data.ts);
      if (!Number.isFinite(parsed)) throw new Error("Ogiltig tidsstämpel");
      const now = Date.now();
      // Clamp to now (never future) and reject anything older than 30 days.
      const clamped = Math.min(parsed, now);
      if (now - clamped > 30 * 24 * 60 * 60 * 1000) throw new Error("Tidsstämpeln är för gammal");
      ts = new Date(clamped).toISOString();
    }
    const lat = data.lat === undefined ? undefined : Number(data.lat);
    const lng = data.lng === undefined ? undefined : Number(data.lng);
    const accuracy = data.accuracy === undefined ? undefined : Number(data.accuracy);
    if (lat !== undefined && (!Number.isFinite(lat) || lat < -90 || lat > 90)) throw new Error("Ogiltig latitud");
    if (lng !== undefined && (!Number.isFinite(lng) || lng < -180 || lng > 180)) throw new Error("Ogiltig longitud");
    if (accuracy !== undefined && (!Number.isFinite(accuracy) || accuracy < 0)) throw new Error("Ogiltig noggrannhet");
    return {
      token: data.token,
      employeeId: data.employeeId,
      type: data.type,
      ts,
      lat,
      lng,
      accuracy,
      kiosk: data.kiosk === true,
      kioskKey: typeof data.kioskKey === "string" && KIOSK_KEY_RE.test(data.kioskKey) ? data.kioskKey : undefined,
    };
  })
  .handler(async ({ data }) => {
    const project = await resolveActiveProject(data.token);
    if (!project.active) throw new Error("Projektet är inte aktivt");

    // Verksamhetens val av incheckningssätt gäller här, inte bara i knapparna.
    const block = checkinBlock(projectCheckinMethod(project as any), {
      kiosk: data.kiosk,
      paired: !!data.kioskKey && data.kioskKey === (project as any).kiosk_key,
    });
    if (block === "tablet_only") throw new Error("Här checkar ni in och ut på den gemensamma stämpelklockan på plats. / Check in and out on the shared tablet at the workplace.");
    if (block === "phone_only") throw new Error("Här checkar ni in och ut i den egna mobilen. / Check in and out on your own phone.");

    // Platsbegränsning: stoppa in-/utcheckning för långt från arbetsplatsen.
    const enforce = (project as any).enforce_location === true;
    if (enforce && project.address_lat && project.address_lng) {
      const radius = project.location_radius_meters || 500;
      if (data.lat === undefined || data.lng === undefined) {
        throw new Error(
          "Platsbegränsning är aktiverad på detta projekt. Vi kunde inte läsa din position – tillåt platsåtkomst i webbläsaren och försök igen. / Location restriction is active. We could not read your position – allow location access and try again.",
        );
      }
      const distance = haversineMeters(data.lat, data.lng, project.address_lat, project.address_lng);
      // Samma regel som i mobilen: telefonens felmarginal räknas personen till godo, med tak.
      if (!withinLocationRadius(distance, radius, data.accuracy)) {
        const km = radius >= 1000 ? `${radius / 1000} km` : `${radius} m`;
        throw new Error(
          `Du är för långt från arbetsplatsen (ca ${Math.round(distance)} m). In- och utcheckning kan bara göras inom ${km} från arbetsplatsen. / You are too far from the site (about ${Math.round(distance)} m). Check-in and check-out are only allowed within ${km} of the site.`,
        );
      }
    }

    const supabase = await getAdmin();
    // Validate that the employee belongs to this project
    const { data: emp, error: empErr } = await supabase
      .from("employees")
      .select("id, companies!inner(project_id)")
      .eq("id", data.employeeId)
      .maybeSingle();
    if (empErr) throw new Error(empErr.message);
    const empProjectId = (emp?.companies as any)?.project_id;
    if (!emp || empProjectId !== project.id) {
      throw new Error("Anställd tillhör inte detta projekt");
    }
    if (data.type === "in") {
      const { resolvePlan } = await import("@/lib/safety-plan.server");
      const { plan } = await resolvePlan(data.token, data.employeeId);
      if (plan) {
        const { data: accepted, error: acceptanceError } = await supabase.from("safety_plan_acceptances").select("id")
          .eq("project_id", project.id).eq("employee_id", data.employeeId).eq("document_version", plan.storage_path).maybeSingle();
        if (acceptanceError || !accepted) throw new Error("Du måste läsa och godkänna arbetsmiljöplanen före incheckning");
      }
    }
    const row: {
      project_id: string;
      employee_id: string;
      type: "in" | "out";
      ts?: string;
      lat?: number;
      lng?: number;
      location_accuracy?: number;
    } = {
      project_id: project.id,
      employee_id: data.employeeId,
      type: data.type,
    };
    if (data.ts) row.ts = data.ts;
    if (data.lat !== undefined) row.lat = data.lat;
    if (data.lng !== undefined) row.lng = data.lng;
    if (data.accuracy !== undefined) row.location_accuracy = data.accuracy;
    const { data: saved, error } = await supabase.from("check_ins").insert(row as any).select("id").single();
    if (error) throw new Error(error.message);
    if (!saved) throw new Error("Stämplingen kunde inte bekräftas");
    const { setCheckedInSession } = await import("@/lib/worker-access.server");
    await setCheckedInSession(project.id, data.employeeId, saved.id, data.type);
    return { ok: true };
  });

export const selfRegisterEmployee = createServerFn({ method: "POST" })
  .inputValidator((data: {
    token: string;
    name: string;
    personalNumber?: string;
    phone?: string;
    role?: string;
    companyId?: string;
    newCompanyName?: string;
    newCompanyOrgNr?: string;
    cardNumber?: string;
  }) => {
    if (!TOKEN_RE.test(data.token)) throw new Error("Ogiltig token");
    const name = (data.name ?? "").trim();
    if (!name || name.length > 200) throw new Error("Ange namn");
    const usingNew = !data.companyId;
    if (!usingNew && (!data.companyId || !UUID_RE.test(data.companyId))) throw new Error("Ogiltigt företag");
    if (usingNew && !(data.newCompanyName ?? "").trim()) throw new Error("Ange företag");
    const check = (s?: string, max = 100) => (s ?? "").trim().slice(0, max);
    return {
      token: data.token,
      name,
      personalNumber: check(data.personalNumber, 50),
      phone: check(data.phone, 50),
      role: check(data.role, 100),
      companyId: data.companyId,
      newCompanyName: check(data.newCompanyName, 200),
      newCompanyOrgNr: check(data.newCompanyOrgNr, 50),
      cardNumber: cleanCardNumber(data.cardNumber),
    };
  })
  .handler(async ({ data }) => {
    const project = await resolveActiveProject(data.token);
    if (!project.active) throw new Error("Projektet är inte aktivt");
    // Kortnumret sparas bara på byggprojekt och krävs bara när projektet har slagit på kravet.
    const cardField = showsCardNumberField((project as any).site_brand, (project as any).industry);
    if (requiresCardNumber(project as any) && !data.cardNumber) throw new Error("Ange kortnummer");
    const supabase = await getAdmin();

    let companyId = data.companyId ?? "";
    if (!companyId) {
      const { data: newCo, error: coErr } = await supabase
        .from("companies")
        .insert({
          project_id: project.id,
          name: data.newCompanyName,
          org_nr: data.newCompanyOrgNr,
          type: "under",
        })
        .select("id")
        .single();
      if (coErr) throw new Error(coErr.message);
      companyId = newCo.id;
    } else {
      // Ensure the chosen company belongs to this project
      const { data: co, error: coErr } = await supabase
        .from("companies")
        .select("id, project_id")
        .eq("id", companyId)
        .maybeSingle();
      if (coErr) throw new Error(coErr.message);
      if (!co || co.project_id !== project.id) throw new Error("Företaget tillhör inte projektet");
    }

    const { data: newEmp, error: empErr } = await supabase
      .from("employees")
      .insert({
        company_id: companyId,
        name: data.name,
        personal_number: data.personalNumber,
        phone: data.phone,
        role: data.role,
        ...(cardField && data.cardNumber ? { id_card_number: data.cardNumber } : {}),
      })
      .select("id")
      .single();
    if (empErr) throw new Error(empErr.message);
    return { employeeId: newEmp.id };
  });
