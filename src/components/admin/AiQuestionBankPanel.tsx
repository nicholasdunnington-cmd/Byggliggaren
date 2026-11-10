import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Check, Copy, ExternalLink, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  AI_ENGINES,
  AI_QUESTIONS,
  aiEngineUrl,
  latestChecks,
  summarizeChecks,
  type AiCheck,
  type AiEngine,
} from "@/lib/ai-question-bank";

const SITE = "https://byggliggaren.com";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm", day: "numeric", month: "short", year: "numeric" });
}

export function AiQuestionBankPanel() {
  const [engine, setEngine] = useState<AiEngine>("chatgpt");
  const [checks, setChecks] = useState<AiCheck[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data, error } = await supabase
        .from("ai_visibility_checks")
        .select("id, question_id, engine, mentioned, checked_at")
        .order("checked_at", { ascending: false })
        .limit(1000);
      if (!active) return;
      if (error) toast.error("Kunde inte läsa tidigare AI-kontroller.");
      setChecks((data as AiCheck[]) ?? []);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const latest = useMemo(() => latestChecks(checks, engine), [checks, engine]);
  const summary = useMemo(() => summarizeChecks(checks, engine), [checks, engine]);
  const engineLabel = AI_ENGINES.find((e) => e.id === engine)?.label ?? engine;

  async function record(questionId: string, mentioned: boolean) {
    setSaving(questionId);
    const { data, error } = await supabase
      .from("ai_visibility_checks")
      .insert({ question_id: questionId, engine, mentioned })
      .select("id, question_id, engine, mentioned, checked_at")
      .single();
    setSaving(null);
    if (error || !data) {
      toast.error("Kunde inte spara kontrollen.");
      return;
    }
    setChecks((prev) => [data as AiCheck, ...prev]);
    toast.success(mentioned ? `Sparat: Byggliggaren nämns i ${engineLabel}.` : `Sparat: Byggliggaren nämns inte i ${engineLabel}.`);
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Frågan är kopierad.");
    } catch {
      toast.error("Kunde inte kopiera.");
    }
  }

  return (
    <section className="rounded-lg border border-border bg-card p-4 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold">AI-frågebank</h2>
          <p className="mt-0.5 text-xs text-muted-foreground [text-wrap:pretty]">
            Öppna frågan i en AI-tjänst, läs svaret och markera om Byggliggaren nämns. Där vi saknas förbättrar vi sidan som ska svara på frågan.
          </p>
        </div>
        <div className="flex shrink-0 gap-1 rounded-md border border-border p-0.5" role="tablist" aria-label="AI-tjänst">
          {AI_ENGINES.map((e) => (
            <button
              key={e.id}
              role="tab"
              aria-selected={engine === e.id}
              onClick={() => setEngine(e.id)}
              className={`rounded px-2.5 py-1 text-xs font-medium ${engine === e.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {e.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-md bg-muted/50 px-3 py-2 text-sm">
        {loading ? (
          <span className="text-muted-foreground">Läser tidigare kontroller…</span>
        ) : (
          <>
            <span className="font-semibold">
              Nämns i {summary.mentioned} av {summary.checked}
            </span>{" "}
            <span className="text-muted-foreground">
              kontrollerade frågor i {engineLabel} ({summary.total - summary.checked} ej kontrollerade). Svaren varierar mellan gånger, så se det som en riktning.
            </span>
          </>
        )}
      </div>

      <ol className="divide-y divide-border">
        {AI_QUESTIONS.map((q, i) => {
          const last = latest.get(q.id);
          return (
            <li key={q.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium [text-wrap:pretty]">
                    <span className="text-muted-foreground">{i + 1}.</span> {q.question}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Svarssida:{" "}
                    <a href={`${SITE}${q.page}`} target="_blank" rel="noreferrer" className="text-primary hover:underline break-all">
                      {q.page}
                    </a>
                    {last && (
                      <>
                        {" · "}
                        <span className={last.mentioned ? "text-foreground" : "text-destructive"}>
                          {last.mentioned ? "Nämns" : "Nämns inte"} ({formatDate(last.checked_at)})
                        </span>
                      </>
                    )}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <a
                    href={aiEngineUrl(engine, q.question)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs font-medium hover:bg-muted"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Fråga {engineLabel}
                  </a>
                  <button
                    onClick={() => copy(q.question)}
                    aria-label="Kopiera frågan"
                    className="inline-flex items-center rounded-md border border-border p-1.5 hover:bg-muted"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => record(q.id, true)}
                    disabled={saving === q.id}
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs font-medium hover:bg-muted disabled:opacity-60"
                  >
                    <Check className="h-3.5 w-3.5" /> Nämns
                  </button>
                  <button
                    onClick={() => record(q.id, false)}
                    disabled={saving === q.id}
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs font-medium hover:bg-muted disabled:opacity-60"
                  >
                    <X className="h-3.5 w-3.5" /> Nämns inte
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
