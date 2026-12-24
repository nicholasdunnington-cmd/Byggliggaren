import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Mic, Square } from "lucide-react";
import { toast } from "sonner";
import { ekDescribeBySpeech } from "@/lib/ek-voice.functions";
import { EK_VOICE_MAX_SECONDS } from "@/lib/ek-jobs";

const TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error ?? new Error("Kunde inte läsa inspelningen"));
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.readAsDataURL(blob);
  });
}

/** Records up to a minute of speech and hands back a tidied job description for the craftsman to review. */
export function EkVoiceButton({ voiceRef, onText }: { voiceRef: string; onText: (text: string, left: number) => void }) {
  const describe = useServerFn(ekDescribeBySpeech);
  const [supported, setSupported] = useState(false);
  const [state, setState] = useState<"idle" | "starting" | "recording" | "working">("idle");
  const [seconds, setSeconds] = useState(0);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    setSupported(typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia);
    return () => {
      if (timer.current != null) window.clearInterval(timer.current);
      const active = recorder.current;
      if (active) { active.ondataavailable = null; active.onstop = null; active.stream.getTracks().forEach(track => track.stop()); }
    };
  }, []);

  function stop() {
    if (timer.current != null) { window.clearInterval(timer.current); timer.current = null; }
    if (recorder.current?.state === "recording") recorder.current.stop();
  }

  async function send(blob: Blob) {
    if (blob.size < 1100) { setState("idle"); toast.error("Inspelningen blev för kort. Håll in och prata några sekunder."); return; }
    setState("working");
    try {
      const result = await describe({ data: { ref: voiceRef, mime: blob.type, audio: await toBase64(blob) } });
      if (result.status === "ok") onText(result.text, result.left);
      else if (result.status === "limit") toast.error("Taket för röstinläsning är nått för det här jobbet. Skriv resten för hand.");
      else if (result.status === "locked") toast.error("Provperioden är slut. Röstinläsning kräver abonnemang.");
      else if (result.status === "empty") toast.error("Vi hörde inget tal. Prova igen närmare telefonen.");
      else toast.error("Inläsningen kunde inte göras om till text. Försök igen.");
    } catch {
      toast.error("Inläsningen kunde inte skickas. Kontrollera täckningen och försök igen.");
    } finally {
      setState("idle");
    }
  }

  async function start() {
    if (state !== "idle") return;
    setState("starting");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setState("idle");
      toast.error("Mikrofonen kunde inte startas. Tillåt mikrofonen för Entreprenadkoll i telefonens inställningar.");
      return;
    }
    const mimeType = TYPES.find(type => MediaRecorder.isTypeSupported(type));
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 96_000 });
    } catch {
      stream.getTracks().forEach(track => track.stop());
      setState("idle");
      toast.error("Telefonen kunde inte starta inspelningen. Försök igen.");
      return;
    }
    const chunks: Blob[] = [];
    rec.ondataavailable = event => { if (event.data.size > 0) chunks.push(event.data); };
    rec.onstop = () => {
      stream.getTracks().forEach(track => track.stop());
      recorder.current = null;
      void send(new Blob(chunks, { type: rec.mimeType || mimeType || "audio/mp4" }));
    };
    recorder.current = rec;
    rec.onstart = () => { setSeconds(0); setState("recording"); };
    try { rec.start(); } catch {
      stream.getTracks().forEach(track => track.stop());
      recorder.current = null;
      setState("idle");
      toast.error("Telefonen kunde inte starta inspelningen. Försök igen.");
      return;
    }
    const began = Date.now();
    timer.current = window.setInterval(() => {
      const passed = Math.floor((Date.now() - began) / 1000);
      setSeconds(passed);
      if (passed >= EK_VOICE_MAX_SECONDS) stop();
    }, 250);
  }

  if (!supported) return null;
  if (state === "recording") {
    return <button type="button" className="ek-mic" data-state="recording" onClick={stop} aria-label="Stoppa inspelningen">
      <Square size={14} fill="currentColor" /> Klar <span className="tabular-nums" aria-hidden="true">0:{String(seconds).padStart(2, "0")}</span>
    </button>;
  }
  return <button type="button" className="ek-mic" disabled={state !== "idle"} onClick={() => { void start(); }}>
    <Mic size={16} /> {state === "starting" ? "Startar mikrofon…" : state === "working" ? "Skriver…" : "Tala in"}
  </button>;
}
