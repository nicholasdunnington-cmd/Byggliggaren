import tls from "node:tls";

/** Liten IMAP-läsare över TLS (port 993). Öppnar inkorgen skrivskyddat och hämtar med PEEK, så inget markeras som läst. */
export type ImapConfig = { host: string; port: number; user: string; pass: string };
export type ImapResponse = { text: string; literals: Buffer[] };
export type ImapSession = {
  examine: (box: string) => Promise<{ uidValidity: number; uidNext: number }>;
  search: (criteria: string) => Promise<number[]>;
  fetch: (uids: number[], items: string) => Promise<Map<number, Buffer>>;
  close: () => Promise<void>;
};

const TIMEOUT_MS = 20000;

export async function openImap(cfg: ImapConfig): Promise<ImapSession> {
  const socket = tls.connect({ host: cfg.host, port: cfg.port, servername: cfg.host });
  let buffer: Buffer = Buffer.alloc(0);
  let failure: Error | null = null;
  let waiter: (() => void) | null = null;
  let tagNo = 0;
  const wake = () => { const w = waiter; waiter = null; w?.(); };
  socket.on("data", (d: Buffer) => { buffer = Buffer.concat([buffer, d]); wake(); });
  socket.on("error", (e: Error) => { failure = new Error(`Anslutningen till inkorgen bröts: ${e.message}`); wake(); });
  socket.on("close", () => { failure ??= new Error("E-postservern stängde anslutningen till inkorgen"); wake(); });

  async function more(deadline: number) {
    if (failure) throw failure;
    const left = deadline - Date.now();
    if (left <= 0) throw new Error("Inkorgen svarade inte i tid");
    await new Promise<void>((resolve) => {
      const t = setTimeout(resolve, left);
      waiter = () => { clearTimeout(t); resolve(); };
    });
  }
  /** En svarsrad. Inbäddade block ({n} följt av n byte) plockas ut ur raden, eftersom de kan innehålla radbrytningar. */
  async function response(deadline: number): Promise<ImapResponse> {
    let text = "";
    const literals: Buffer[] = [];
    for (;;) {
      const end = buffer.indexOf("\r\n");
      if (end < 0) { await more(deadline); continue; }
      const line = buffer.subarray(0, end).toString("latin1");
      buffer = buffer.subarray(end + 2);
      const lit = /\{(\d+)\}$/.exec(line);
      if (!lit) return { text: text + line, literals };
      const size = Number(lit[1]);
      while (buffer.length < size) await more(deadline);
      literals.push(Buffer.from(buffer.subarray(0, size)));
      buffer = buffer.subarray(size);
      text += `${line.slice(0, lit.index)}{#${literals.length - 1}}`;
    }
  }
  async function cmd(line: string, label = line): Promise<ImapResponse[]> {
    const tag = `A${++tagNo}`;
    socket.write(`${tag} ${line}\r\n`);
    const deadline = Date.now() + TIMEOUT_MS;
    const out: ImapResponse[] = [];
    for (;;) {
      const r = await response(deadline);
      if (!r.text.startsWith(`${tag} `)) { out.push(r); continue; }
      if (!/^\S+ OK\b/i.test(r.text)) throw new Error(`${label}: ${r.text.slice(tag.length + 1)}`.slice(0, 300));
      return out;
    }
  }

  try {
    const hello = await response(Date.now() + TIMEOUT_MS);
    if (!/^\* OK\b/i.test(hello.text)) throw new Error("Inkorgen tog inte emot anslutningen");
    // Lösenordet skickas kodat i ett stycke, så att specialtecken aldrig kan tolkas som kommandon.
    await cmd(`AUTHENTICATE PLAIN ${Buffer.from(`\0${cfg.user}\0${cfg.pass}`, "utf8").toString("base64")}`, "Inloggningen till inkorgen");
  } catch (e) {
    socket.destroy();
    throw e;
  }

  return {
    async examine(box) {
      const rs = await cmd(`EXAMINE ${box}`);
      const num = (re: RegExp) => Number(rs.map((r) => re.exec(r.text)?.[1]).find(Boolean) ?? 0);
      return { uidValidity: num(/UIDVALIDITY (\d+)/i), uidNext: num(/UIDNEXT (\d+)/i) };
    },
    async search(criteria) {
      const rs = await cmd(`UID SEARCH ${criteria}`);
      return rs.flatMap((r) => (/^\* SEARCH\b(.*)$/i.exec(r.text)?.[1] ?? "").trim().split(/\s+/).filter(Boolean).map(Number)).filter(Number.isFinite).sort((a, b) => a - b);
    },
    async fetch(uids, items) {
      const out = new Map<number, Buffer>();
      for (let i = 0; i < uids.length; i += 100) {
        const rs = await cmd(`UID FETCH ${uids.slice(i, i + 100).join(",")} (UID ${items})`);
        for (const r of rs) {
          const uid = Number(/\bUID (\d+)/i.exec(r.text)?.[1]);
          if (/^\* \d+ FETCH\b/i.test(r.text) && uid && r.literals[0]) out.set(uid, r.literals[0]);
        }
      }
      return out;
    },
    async close() {
      try { socket.write(`A${++tagNo} LOGOUT\r\n`); } catch { /* redan stängd */ }
      socket.destroy();
    },
  };
}
