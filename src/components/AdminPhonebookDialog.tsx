import { useMemo, useState } from "react";
import { BookUser, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

type Person = { id: string; name: string; role?: string | null; phone?: string | null; companies?: { name?: string } | null };

/** Admin view of the project's phonebook, built from the people the admin already manages. */
export function AdminPhonebookDialog({ employees, phonebookEnabled }: { employees: Person[]; phonebookEnabled: boolean }) {
  const [open, setOpen] = useState(false);
  const groups = useMemo(() => {
    const map = new Map<string, Person[]>();
    for (const e of employees) {
      const key = e.companies?.name || "Utan företag";
      map.set(key, [...(map.get(key) ?? []), e]);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b, "sv"));
  }, [employees]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline"><BookUser className="h-4 w-4 mr-1.5" />Telefonbok</Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[min(88dvh,40rem)] flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b border-border px-4 py-4 pr-12 text-left">
          <DialogTitle>Projektets telefonbok</DialogTitle>
          <DialogDescription>
            {phonebookEnabled
              ? "Incheckad personal ser samma lista i mobilen."
              : "Bara du som administratör ser listan. Slå på telefonboken under Inställningar → Behörigheter om personalen också ska se den."}
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3">
          {employees.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Inga personer än.</p>
          ) : (
            groups.map(([company, people]) => (
              <section key={company} className="py-2">
                <h3 className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">{company}</h3>
                <ul className="divide-y divide-border">
                  {people.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 py-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{p.name}</p>
                        {p.role && <p className="truncate text-xs text-muted-foreground">{p.role}</p>}
                      </div>
                      {p.phone ? (
                        <a href={`tel:${p.phone.replace(/[^\d+]/g, "")}`} className="inline-flex shrink-0 items-center gap-1.5 text-sm text-primary hover:underline">
                          <Phone className="h-3.5 w-3.5" />{p.phone}
                        </a>
                      ) : (
                        <span className="shrink-0 text-xs text-muted-foreground">Nummer saknas</span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
