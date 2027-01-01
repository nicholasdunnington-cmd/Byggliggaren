import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DICTS, type Lang } from "@/lib/checkin-i18n";
import { PERSONAL_CHECKIN_TEXT } from "@/lib/checkin-personal";

export function CheckinPersonPicker({ employees, value, onChange, personal, restaurant, lang }: {
  employees: Array<{ id: string; name: string; role?: string | null }>;
  value: string; onChange: (id: string) => void; personal: boolean; restaurant: boolean; lang: Lang;
}) {
  const [changing, setChanging] = useState(false);
  const selected = employees.find((e) => e.id === value);
  const t = DICTS[lang];
  if (personal && selected && !changing) return (
    <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-card px-3 py-2">
      <span className="min-w-0 break-words text-base font-semibold">{selected.name}</span>
      <Button variant="ghost" className="h-auto min-h-11 shrink-0 whitespace-normal text-primary" onClick={() => setChanging(true)}>{PERSONAL_CHECKIN_TEXT[lang].change}</Button>
    </div>
  );
  return <>
    <label className="mb-2 block text-sm font-medium">{t.selectName}</label>
    <Select value={value} onValueChange={(id) => { onChange(id); setChanging(false); }}>
      <SelectTrigger aria-label={t.selectName} className={`h-12 text-base${restaurant ? " bg-card" : ""}`}><SelectValue placeholder={t.selectPlaceholder} /></SelectTrigger>
      <SelectContent className="checkin-controls rounded-md">
        {employees.length ? employees.map((e) => <SelectItem key={e.id} value={e.id} className="py-3 text-base">{e.name}{e.role ? <span className="text-muted-foreground"> · {e.role}</span> : null}</SelectItem>) : <div className="px-3 py-2 text-sm text-muted-foreground">{t.noEmployees}</div>}
      </SelectContent>
    </Select>
  </>;
}