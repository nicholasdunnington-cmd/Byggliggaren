import { skvTime, type SkvProject, type SkvCheckIn, type SkvAudit } from "./skv-xml";

export type InspectionRow = SkvCheckIn & { employees?: (NonNullable<SkvCheckIn["employees"]> & { role?: string | null }) | null };
export type InspectionAudit = SkvAudit & { edited_by?: string };
export type InspectionContext = { project?: SkvProject; audits?: InspectionAudit[]; period?: string };
const time = (value?: string | null) => value ? skvTime(value).replace("T", " ") : "";
const kind = (value?: string | null) => value === "in" ? "IN" : value === "out" ? "UT" : "";

/** One complete row per event and per audited action; absent customer fields stay empty. */
export function inspectionRecords(rows: InspectionRow[], context: InspectionContext = {}) {
  const ids = new Set(rows.map(row => row.id));
  const audits = (context.audits ?? []).filter(a => ids.has(a.check_in_id))
    .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
  const byId = new Map(rows.map(row => [row.id, row]));
  const project = context.project;
  const base = (row: InspectionRow) => [project?.name ?? "", project?.address ?? "", project?.city ?? "", project?.skv_id ?? "", project?.byggherre ?? "", project?.huvudentreprenor ?? "", project?.org_nr ?? "", context.period ?? "Hela historiken", row.id, row.employees?.name ?? "", row.employees?.personal_number ?? "", row.employees?.companies?.name ?? "", row.employees?.companies?.org_nr ?? "", row.employees?.role ?? ""];
  const events = rows.map(row => {
    const original = audits.find(a => a.check_in_id === row.id && a.action === "edit");
    return [...base(row), "Stämpling", time(row.ts), kind(row.type), time(original?.old_ts ?? row.ts), kind(original?.old_type ?? row.type), "", "", "", "", "", "", "", project?.byggherre_org_nr ?? ""];
  });
  const changes = audits.flatMap(a => {
    const row = byId.get(a.check_in_id);
    if (!row) return [];
    return [[...base(row), a.action === "create" ? "Tillägg" : "Rättelse", time(row.ts), kind(row.type), "", "", a.id, time(a.created_at), a.editor_name ?? a.edited_by ?? "", a.editor_identity ?? "", `${time(a.old_ts)} ${kind(a.old_type)}`.trim(), `${time(a.new_ts)} ${kind(a.new_type)}`.trim(), a.reason ?? "", project?.byggherre_org_nr ?? ""]];
  });
  return { events, changes };
}

export const inspectionColumns = ["Projekt/verksamhet", "Adress", "Ort", "Byggplats-ID", "Byggherre", "Huvudentreprenör/företag", "Huvudentreprenörens/verksamhetens organisationsnummer", "Urval", "Stämplings-ID", "Namn", "Personnummer/samordningsnummer/utländskt ID", "Företag", "Företagets organisationsnummer", "Roll", "Post", "Aktuell tid (svensk tid)", "Typ", "Ursprunglig tid (svensk tid)", "Ursprunglig typ", "Rättelse-ID", "Ändrad/registrerad (svensk tid)", "Utförd av", "Utförarens identifiering", "Tidigare värde", "Nytt värde", "Anledning", "Byggherrens organisationsnummer"];

export function buildInspectionCsv(rows: InspectionRow[], context: InspectionContext = {}) {
  const { events, changes } = inspectionRecords(rows, context);
  const quote = (value: string) => `"${value.replace(/"/g, '""')}"`;
  return "\uFEFF" + [inspectionColumns, ...events, ...changes].map(row => row.map(quote).join(",")).join("\r\n");
}

export function exportCsv(rows: InspectionRow[], context: InspectionContext = {}) {
  download(new Blob([buildInspectionCsv(rows, context)], { type: "text/csv;charset=utf-8" }), `personalliggare-${new Date().toISOString().slice(0, 10)}.csv`);
}

function esc(value: unknown) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

export function buildInspectionHtml(rows: InspectionRow[], context: InspectionContext = {}) {
  const { events, changes } = inspectionRecords(rows, context);
  const project = context.project;
  const table = (headers: string[], data: string[][]) => `<table><thead><tr>${headers.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${data.map(row => `<tr>${row.map(cell => `<td>${esc(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  return `<!doctype html><html lang="sv"><head><meta charset="utf-8"><title>Personalliggare – ${esc(project?.name)}</title><style>
  @page{size:A4 landscape;margin:12mm}body{font-family:Arial,sans-serif;color:#000;margin:0;font-size:11px}h1{font-size:20px}h2{font-size:14px;margin-top:20px}table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:9px}th,td{border:1px solid #aaa;padding:5px;text-align:left;vertical-align:top;overflow-wrap:anywhere}th{background:#eee}thead{display:table-header-group}tr{break-inside:avoid}p{line-height:1.5}
  </style></head><body><h1>Personalliggare – ${esc(project?.name)}</h1><p>Adress: ${esc(project?.address)} · Ort: ${esc(project?.city)}<br>Byggplats-ID: ${esc(project?.skv_id)}<br>Byggherre: ${esc(project?.byggherre)} · Byggherrens organisationsnummer: ${esc(project?.byggherre_org_nr)}<br>Huvudentreprenör/företag: ${esc(project?.huvudentreprenor)} · Organisationsnummer: ${esc(project?.org_nr)}<br>Urval: ${esc(context.period ?? "Hela historiken")} · Skapad: ${time(new Date().toISOString())}<br>Alla tider visas i svensk tid (CET/CEST), inklusive sekunder.</p>
  <h2>Stämplingar (${events.length})</h2>${table(["Aktuell tid / typ", "Namn / personidentifiering", "Företag / organisationsnummer", "Roll", "Ursprunglig tid / typ", "Stämplings-ID"], events.map(r => [`${r[15]} ${r[16]}`, `${r[9]}\n${r[10]}`, `${r[11]}\n${r[12]}`, r[13], `${r[17]} ${r[18]}`, r[8]]))}
  <h2>Rättelser och tillägg (${changes.length})</h2>${table(["Registrerad / åtgärd", "Person / företag / identifiering", "Utförd av / identifiering", "Tidigare värde", "Nytt värde", "Anledning", "Stämplings-ID / rättelse-ID"], changes.map(r => [`${r[20]} ${r[14]}`, `${r[9]}\n${r[10]}\n${r[11]}\n${r[12]}`, `${r[21]}\n${r[22]}`, r[23], r[24], r[25], `${r[8]}\n${r[19]}`]))}</body></html>`;
}

export function exportPdf(rows: InspectionRow[], context: InspectionContext = {}) {
  const w = window.open("", "_blank");
  if (!w) return;
  w.document.write(buildInspectionHtml(rows, context));
  w.document.close();
  w.focus();
  w.print();
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}