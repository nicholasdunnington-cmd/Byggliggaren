// Genererar XML enligt Skatteverkets XML-schema för personalliggare v1.1
// (byggverksamhet). Referens: beskrivning_schema.pdf, Skatteverket.
//
// Struktur:
//   Personalliggare
//     Verksamhetstyp            (Bygg)
//     Skapad/TidpunktSkapad, SkapadAvMjukvara, Mjukvaruversion
//     FilterBygg                (tom vid totaluttag)
//       Period/From, Period/Tom (From = Tom vid ögonblicksbild)
//     ArbetsplatsBygg Identifikationsnummer="..."
//       Byggherre/Namn, Organisationsnummer
//       Aktivitetslogg
//         Aktivitet AktivitetsID="..."
//           Loggtidpunkt
//           Rattelse (RattarAktivitet, Rattelsetyp, UtfordAv)
//           Byggverksamhetsbedrivare/Namn, Organisationsnummer
//           VerksamPerson/Namn, Identitetsnummer
//           Arbetspass/Starttidpunkt | Sluttidpunkt
//           Kommentar

export const SKV_SOFTWARE_NAME = "Byggliggaren";
export const SKV_SOFTWARE_VERSION = "1.1";

export type SkvProject = {
  id: string;
  name?: string | null;
  address?: string | null;
  city?: string | null;
  skv_id: string | null;
  org_nr: string | null;
  byggherre: string | null;
  byggherre_org_nr?: string | null;
  huvudentreprenor?: string | null;
};

export type SkvCheckIn = {
  id: string;
  ts: string;
  type: string;
  employee_id: string;
  employees?: {
    name: string;
    personal_number?: string | null;
    companies?: { name: string; org_nr?: string | null } | null;
  } | null;
};

/** Rad ur check_in_audits – används för att skapa rättelseaktiviteter. */
export type SkvAudit = {
  id: string;
  check_in_id: string;
  created_at: string;
  action: string;
  old_ts: string | null;
  old_type: string | null;
  new_ts: string;
  new_type: string;
  reason: string | null;
  editor_name?: string | null;
  editor_identity?: string | null;
};

export type SkvExportMode = "total" | "period" | "snapshot";

export type SkvExportOptions = {
  mode: SkvExportMode;
  /** ISO-tid, används vid mode "period" */
  from?: string;
  /** ISO-tid, används vid mode "period" */
  to?: string;
  /** Tidpunkt för ögonblicksbild, default = nu */
  at?: string;
  audits?: SkvAudit[];
};

function esc(s: string | null | undefined): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** YYYY-MM-DDTHH:MM:SS i svensk lokaltid (schemat anger inget tidszonssuffix). */
export function skvTime(ts: string | Date): string {
  const d = typeof ts === "string" ? new Date(ts) : ts;
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Stockholm",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}:${get("second")}`;
}

/** Filnamn enligt schemat: [Identifikationsnummer]_[YYYY-MM-DD_HHMMSS].xml */
export function skvFilename(project: Pick<SkvProject, "skv_id">, at: Date = new Date()): string {
  const stamp = skvTime(at).replace("T", "_").replace(/:/g, "");
  const ident = (project.skv_id ?? "").trim().replace(/[^A-Za-z0-9-]/g, "") || "personalliggare";
  return `${ident}_${stamp}.xml`;
}

type Activity = {
  activityId: string;
  loggedAt: string;
  company?: { name: string; orgNr: string } | null;
  person: { name: string; identity: string };
  start?: string;
  end?: string;
  comment?: string;
  correction?: {
    correctsActivityId: string;
    type: "Ersatter" | "Makulerar";
    byName: string;
    byIdentity: string;
  };
};

function activityXml(a: Activity): string {
  const lines: string[] = [];
  lines.push(`    <Aktivitet AktivitetsID="${esc(a.activityId)}">`);
  lines.push(`      <Loggtidpunkt>${esc(a.loggedAt)}</Loggtidpunkt>`);
  if (a.correction) {
    lines.push(`      <Rattelse>`);
    lines.push(`        <RattarAktivitet>${esc(a.correction.correctsActivityId)}</RattarAktivitet>`);
    lines.push(`        <Rattelsetyp>${a.correction.type}</Rattelsetyp>`);
    lines.push(`        <UtfordAv>`);
    lines.push(`          <Namn>${esc(a.correction.byName)}</Namn>`);
    lines.push(`          <Identitetsnummer>${esc(a.correction.byIdentity)}</Identitetsnummer>`);
    lines.push(`        </UtfordAv>`);
    lines.push(`      </Rattelse>`);
  }
  if (a.company && (a.company.name || a.company.orgNr)) {
    lines.push(`      <Byggverksamhetsbedrivare>`);
    lines.push(`        <Namn>${esc(a.company.name)}</Namn>`);
    lines.push(`        <Organisationsnummer>${esc(a.company.orgNr)}</Organisationsnummer>`);
    lines.push(`      </Byggverksamhetsbedrivare>`);
  }
  lines.push(`      <VerksamPerson>`);
  lines.push(`        <Namn>${esc(a.person.name)}</Namn>`);
  lines.push(`        <Identitetsnummer>${esc(a.person.identity)}</Identitetsnummer>`);
  lines.push(`      </VerksamPerson>`);
  lines.push(`      <Arbetspass>`);
  if (a.start) lines.push(`        <Starttidpunkt>${esc(a.start)}</Starttidpunkt>`);
  if (a.end) lines.push(`        <Sluttidpunkt>${esc(a.end)}</Sluttidpunkt>`);
  lines.push(`      </Arbetspass>`);
  if (a.comment) lines.push(`      <Kommentar>${esc(a.comment)}</Kommentar>`);
  lines.push(`    </Aktivitet>`);
  return lines.join("\n");
}

function personOf(r: SkvCheckIn) {
  return {
    name: r.employees?.name ?? "",
    identity: r.employees?.personal_number ?? "",
  };
}

function companyOf(r: SkvCheckIn) {
  const c = r.employees?.companies;
  if (!c) return null;
  return { name: c.name ?? "", orgNr: c.org_nr ?? "" };
}

function buildActivities(checkIns: SkvCheckIn[], audits: SkvAudit[]): Activity[] {
  const auditsByCheckIn = new Map<string, SkvAudit[]>();
  for (const a of audits) {
    if (a.action !== "edit") continue;
    const list = auditsByCheckIn.get(a.check_in_id) ?? [];
    list.push(a);
    auditsByCheckIn.set(a.check_in_id, list);
  }
  for (const list of auditsByCheckIn.values()) {
    list.sort((x, y) => x.created_at.localeCompare(y.created_at));
  }

  const activities: Activity[] = [];
  for (const r of checkIns) {
    const chain = auditsByCheckIn.get(r.id) ?? [];
    const person = personOf(r);
    const company = companyOf(r);

    // Ursprunglig aktivitet: värdena innan första rättelsen (om någon finns).
    const firstAudit = chain[0];
    const creationAudit = audits.find(a => a.check_in_id === r.id && a.action === "create");
    const originalTs = firstAudit?.old_ts ?? r.ts;
    const originalType = firstAudit?.old_type ?? r.type;

    let currentId = r.id;
    activities.push({
      activityId: currentId,
      loggedAt: skvTime(creationAudit?.created_at ?? originalTs),
      ...(creationAudit ? { comment: `Efterhandsregistrering: ${creationAudit.reason ?? ""} · ${creationAudit.editor_name ?? ""} · ${creationAudit.editor_identity ?? ""}` } : {}),
      company,
      person,
      ...(originalType === "in"
        ? { start: skvTime(originalTs) }
        : { end: skvTime(originalTs) }),
    });

    for (const a of chain) {
      const correctedId = a.id;
      activities.push({
        activityId: correctedId,
        loggedAt: skvTime(a.created_at),
        company,
        person,
        ...(a.new_type === "in" ? { start: skvTime(a.new_ts) } : { end: skvTime(a.new_ts) }),
        comment: a.reason ?? undefined,
        correction: {
          correctsActivityId: currentId,
          type: "Ersatter",
          byName: a.editor_name?.trim() || "Projektadministratör",
          byIdentity: a.editor_identity?.trim() || "",
        },
      });
      currentId = correctedId;
    }
  }

  activities.sort((a, b) => a.loggedAt.localeCompare(b.loggedAt));
  return activities;
}

/**
 * Filtrerar registreringar enligt valt läge.
 * - total: allt
 * - period: tidpunkt inom [from, to]
 * - snapshot: senaste incheckning för dem som är verksamma just nu
 */
function filterCheckIns(checkIns: SkvCheckIn[], opts: SkvExportOptions): SkvCheckIn[] {
  const sorted = [...checkIns].sort((a, b) => a.ts.localeCompare(b.ts));
  if (opts.mode === "period") {
    const from = opts.from ? new Date(opts.from).getTime() : -Infinity;
    const to = opts.to ? new Date(opts.to).getTime() : Infinity;
    return sorted.filter((r) => {
      const times = [r.ts, ...(opts.audits ?? []).filter(a => a.check_in_id === r.id).flatMap(a => [a.old_ts,a.new_ts,a.created_at]).filter((t): t is string => !!t)];
      return times.some(t => Date.parse(t) >= from && Date.parse(t) <= to);
    });
  }
  if (opts.mode === "snapshot") {
    const at = opts.at ? new Date(opts.at).getTime() : Date.now();
    // Sista händelsen per person fram till ögonblicket; är den "in" är personen verksam.
    const last = new Map<string, SkvCheckIn>();
    for (const r of sorted) {
      if (new Date(r.ts).getTime() > at) continue;
      last.set(r.employee_id, r);
    }
    return [...last.values()].filter((r) => r.type === "in").sort((a, b) => a.ts.localeCompare(b.ts));
  }
  return sorted;
}

export function buildSkvXml(
  project: SkvProject,
  checkIns: SkvCheckIn[],
  options: SkvExportOptions = { mode: "total" },
): string {
  const rows = filterCheckIns(checkIns, options);
  const relevantIds = new Set(rows.map((r) => r.id));
  const audits = (options.audits ?? []).filter((a) => relevantIds.has(a.check_in_id));
  const activities = buildActivities(rows, audits);

  const createdAt = skvTime(new Date());

  let filterXml = `  <FilterBygg />`;
  if (options.mode === "period") {
    filterXml = `  <FilterBygg>
    <Period>
      <From>${esc(options.from ? skvTime(options.from) : createdAt)}</From>
      <Tom>${esc(options.to ? skvTime(options.to) : createdAt)}</Tom>
    </Period>
  </FilterBygg>`;
  } else if (options.mode === "snapshot") {
    const at = skvTime(options.at ?? new Date());
    filterXml = `  <FilterBygg>
    <Period>
      <From>${esc(at)}</From>
      <Tom>${esc(at)}</Tom>
    </Period>
  </FilterBygg>`;
  }

  const byggherreXml =
    project.byggherre || project.byggherre_org_nr
      ? `    <Byggherre>
      <Namn>${esc(project.byggherre)}</Namn>
      <Organisationsnummer>${esc(project.byggherre_org_nr)}</Organisationsnummer>
    </Byggherre>
`
      : "";

  const loggXml = activities.length
    ? `    <Aktivitetslogg>
${activities.map(activityXml).join("\n")}
    </Aktivitetslogg>`
    : `    <Aktivitetslogg />`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<Personalliggare>
  <Verksamhetstyp>Bygg</Verksamhetstyp>
  <Skapad>
    <TidpunktSkapad>${esc(createdAt)}</TidpunktSkapad>
    <SkapadAvMjukvara>${esc(SKV_SOFTWARE_NAME)}</SkapadAvMjukvara>
    <Mjukvaruversion>${esc(SKV_SOFTWARE_VERSION)}</Mjukvaruversion>
  </Skapad>
${filterXml}
  <ArbetsplatsBygg Identifikationsnummer="${esc(project.skv_id)}">
${byggherreXml}${loggXml}
  </ArbetsplatsBygg>
</Personalliggare>
`;
}

export function downloadXml(filename: string, xml: string) {
  const blob = new Blob([xml], { type: "application/xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
