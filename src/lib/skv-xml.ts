// Genererar XML enligt Skatteverkets schema för personalliggare (byggverksamhet)
// Referens: https://www.skatteverket.se/download/18.5a85666214dbad743ff56e5/1452519264124/beskrivning_schema.pdf

type Project = {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  skv_id: string | null;
  org_nr: string | null;
  byggherre: string | null;
  huvudentreprenor: string | null;
};

type CheckIn = {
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

function esc(s: string | null | undefined): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function iso(ts: string): string {
  // ISO 8601 utan millisekunder, med tidszon
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  const tzMin = -d.getTimezoneOffset();
  const sign = tzMin >= 0 ? "+" : "-";
  const tz = `${sign}${pad(Math.floor(Math.abs(tzMin) / 60))}:${pad(Math.abs(tzMin) % 60)}`;
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}${tz}`
  );
}

type Pair = { ts: string; type: string };

export function buildSkvXml(project: Project, checkIns: CheckIn[]): string {
  // Gruppera registreringar per anställd och företag
  type Reg = {
    personnummer: string;
    namn: string;
    foretag: string;
    orgnr: string;
    incheckning: string;
    utcheckning?: string;
  };

  // Sortera stigande
  const sorted = [...checkIns].sort((a, b) => a.ts.localeCompare(b.ts));
  const byEmp = new Map<string, { rows: Pair[]; emp: CheckIn["employees"] }>();
  for (const r of sorted) {
    if (!byEmp.has(r.employee_id)) byEmp.set(r.employee_id, { rows: [], emp: r.employees });
    byEmp.get(r.employee_id)!.rows.push({ ts: r.ts, type: r.type });
  }

  const regs: Reg[] = [];
  for (const [, { rows, emp }] of byEmp) {
    let openIn: string | null = null;
    for (const r of rows) {
      if (r.type === "in") {
        if (openIn) {
          // tidigare in utan ut – stäng som öppen
          regs.push({
            personnummer: emp?.personal_number ?? "",
            namn: emp?.name ?? "",
            foretag: emp?.companies?.name ?? "",
            orgnr: emp?.companies?.org_nr ?? "",
            incheckning: openIn,
          });
        }
        openIn = r.ts;
      } else if (r.type === "out" && openIn) {
        regs.push({
          personnummer: emp?.personal_number ?? "",
          namn: emp?.name ?? "",
          foretag: emp?.companies?.name ?? "",
          orgnr: emp?.companies?.org_nr ?? "",
          incheckning: openIn,
          utcheckning: r.ts,
        });
        openIn = null;
      }
    }
    if (openIn) {
      regs.push({
        personnummer: emp?.personal_number ?? "",
        namn: emp?.name ?? "",
        foretag: emp?.companies?.name ?? "",
        orgnr: emp?.companies?.org_nr ?? "",
        incheckning: openIn,
      });
    }
  }

  const now = iso(new Date().toISOString());

  const personerXml = regs
    .map(
      (r) => `    <Person>
      <Personnummer>${esc(r.personnummer)}</Personnummer>
      <Namn>${esc(r.namn)}</Namn>
      <Verksamhetsutovare>
        <Organisationsnummer>${esc(r.orgnr)}</Organisationsnummer>
        <Namn>${esc(r.foretag)}</Namn>
      </Verksamhetsutovare>
      <Narvaroregistrering>
        <Incheckning>${esc(r.incheckning ? iso(r.incheckning) : "")}</Incheckning>${
          r.utcheckning ? `\n        <Utcheckning>${esc(iso(r.utcheckning))}</Utcheckning>` : ""
        }
      </Narvaroregistrering>
    </Person>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<Personalliggare xmlns="http://xmls.skatteverket.se/se/skatteverket/da/personalliggare/4.0" version="4.0">
  <Identifikation>
    <PostId>${esc(project.id)}</PostId>
    <DatumTid>${esc(now)}</DatumTid>
    <Programnamn>Byggliggaren</Programnamn>
    <Programversion>1.0</Programversion>
  </Identifikation>
  <Arbetsplats>
    <SkatteverketsId>${esc(project.skv_id)}</SkatteverketsId>
    <Namn>${esc(project.name)}</Namn>
    <Adress>${esc([project.address, project.city].filter(Boolean).join(", "))}</Adress>
  </Arbetsplats>
  <Byggherre>
    <Namn>${esc(project.byggherre)}</Namn>
  </Byggherre>
  <Huvudentreprenor>
    <Organisationsnummer>${esc(project.org_nr)}</Organisationsnummer>
    <Namn>${esc(project.huvudentreprenor)}</Namn>
  </Huvudentreprenor>
  <Narvaroregistreringar>
${personerXml}
  </Narvaroregistreringar>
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
