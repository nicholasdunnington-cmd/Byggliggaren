import tls from "node:tls";
import { dotStuff } from "./mime-message";

/** Liten SMTP-klient över TLS (port 465) för utskick via kundens eget e-postkonto. Fungerar både lokalt och publicerat. */
export class SmtpError extends Error {
  code: number;
  /** Fel i anslutning eller inloggning: lönlöst att fortsätta med nästa mejl i samma omgång. */
  fatal: boolean;
  constructor(message: string, code: number, fatal: boolean) { super(message); this.code = code; this.fatal = fatal; }
}

export type SmtpConfig = { host: string; port: number; user: string; pass: string };
export type SmtpSession = { send: (from: string, to: string, raw: string) => Promise<void>; close: () => Promise<void> };

const TIMEOUT_MS = 20000;
const b64 = (v: string) => Buffer.from(v, "utf8").toString("base64");
const ADDR = /^[^\s<>\r\n]+@[^\s<>\r\n]+$/;

export async function openSmtp(cfg: SmtpConfig): Promise<SmtpSession> {
  const socket = tls.connect({ host: cfg.host, port: cfg.port, servername: cfg.host });
  socket.setEncoding("utf8");
  let buffer = "";
  let failure: SmtpError | null = null;
  let waiter: (() => void) | null = null;
  const wake = () => { const w = waiter; waiter = null; w?.(); };
  socket.on("data", (d: string) => { buffer += d; wake(); });
  socket.on("error", (e: Error) => { failure = new SmtpError(`Anslutningen till e-postservern bröts: ${e.message}`, 0, true); wake(); });
  socket.on("close", () => { failure ??= new SmtpError("E-postservern stängde anslutningen", 0, true); wake(); });

  /** Ett svar kan vara flera rader; sista raden har mellanslag efter koden ("250 OK"). */
  async function reply(): Promise<{ code: number; text: string }> {
    const deadline = Date.now() + TIMEOUT_MS;
    for (;;) {
      const lines = buffer.split("\r\n");
      for (let i = 0; i < lines.length - 1; i++) {
        if (/^\d{3} /.test(lines[i] ?? "") || /^\d{3}$/.test(lines[i] ?? "")) {
          const text = lines.slice(0, i + 1).join("\n");
          buffer = lines.slice(i + 1).join("\r\n");
          return { code: Number((lines[i] ?? "").slice(0, 3)), text };
        }
      }
      if (failure) throw failure;
      const left = deadline - Date.now();
      if (left <= 0) throw new SmtpError("E-postservern svarade inte i tid", 0, true);
      await new Promise<void>((resolve) => {
        const t = setTimeout(resolve, left);
        waiter = () => { clearTimeout(t); resolve(); };
      });
    }
  }
  async function cmd(line: string, expect: number[], fatal: boolean, label = line) {
    socket.write(`${line}\r\n`);
    const r = await reply();
    if (!expect.includes(r.code)) throw new SmtpError(`${label}: ${r.text}`.slice(0, 400), r.code, fatal || r.code === 421);
    return r;
  }

  try {
    const hello = await reply();
    if (hello.code !== 220) throw new SmtpError(`E-postservern tog inte emot anslutningen: ${hello.text}`, hello.code, true);
    await cmd(`EHLO ${cfg.user.split("@")[1] || "localhost"}`, [250], true, "EHLO");
    await cmd("AUTH LOGIN", [334], true);
    await cmd(b64(cfg.user), [334], true, "Inloggning (användarnamn)");
    await cmd(b64(cfg.pass), [235], true, "Inloggningen till e-postkontot misslyckades");
  } catch (e) {
    socket.destroy();
    throw e;
  }

  return {
    async send(from, to, raw) {
      if (!ADDR.test(from) || !ADDR.test(to)) throw new SmtpError("Ogiltig e-postadress", 553, false);
      await cmd(`MAIL FROM:<${from}>`, [250], false, "Avsändaren godkändes inte");
      try {
        await cmd(`RCPT TO:<${to}>`, [250, 251], false, "Mottagaren godkändes inte");
        await cmd("DATA", [354], false);
      } catch (e) {
        // Nollställer servern så att nästa mejl i samma anslutning inte ärver den avbrutna sändningen.
        if (e instanceof SmtpError && !e.fatal) await cmd("RSET", [250], true).catch(() => { (e as SmtpError).fatal = true; });
        throw e;
      }
      await cmd(`${dotStuff(raw).replace(/\r\n$/, "")}\r\n.`, [250], false, "Meddelandet togs inte emot");
    },
    async close() {
      try { socket.write("QUIT\r\n"); await reply(); } catch { /* servern kan redan ha stängt */ }
      socket.destroy();
    },
  };
}
