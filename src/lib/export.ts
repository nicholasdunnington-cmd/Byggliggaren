import { formatDateTime } from "./presence";

export function exportCsv(rows: any[]) {
  const header = ["Tid (svensk tid)", "Namn", "Företag", "Roll", "Typ"];
  const lines = [header.join(",")];
  for (const r of rows) {
    const cells = [
      formatDateTime(r.ts),
      r.employees?.name ?? "",
      r.employees?.companies?.name ?? "",
      r.employees?.role ?? "",
      r.type === "in" ? "IN" : "UT",
    ].map((s) => `"${String(s).replace(/"/g, '""')}"`);
    lines.push(cells.join(","));
  }
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  download(blob, `personalliggare-${new Date().toISOString().slice(0, 10)}.csv`);
}

export function exportPdf(rows: any[]) {
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Personalliggare</title>
<style>
body{font-family:system-ui,sans-serif;color:#000;padding:24px;}
h1{font-size:18px;margin:0 0 12px;}
table{width:100%;border-collapse:collapse;font-size:11px;}
th,td{border:1px solid #000;padding:6px 8px;text-align:left;}
th{background:#eee;}
</style></head><body>
<h1>Personalliggare — ${new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" })}</h1>
<p style="font-size:11px;margin:0 0 10px;">Alla tider visas i svensk tid (CET/CEST).</p>
<table><thead><tr><th>Tid (svensk tid)</th><th>Namn</th><th>Företag</th><th>Roll</th><th>Typ</th></tr></thead><tbody>
${rows
  .map(
    (r) =>
      `<tr><td>${formatDateTime(r.ts)}</td><td>${esc(r.employees?.name)}</td><td>${esc(r.employees?.companies?.name)}</td><td>${esc(r.employees?.role)}</td><td>${r.type === "in" ? "IN" : "UT"}</td></tr>`
  )
  .join("")}
</tbody></table>
<script>window.onload=()=>window.print();</script>
</body></html>`;
  const w = window.open("", "_blank");
  if (!w) return;
  w.document.write(html);
  w.document.close();
}

function esc(s: any) {
  return String(s ?? "").replace(/</g, "&lt;");
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
