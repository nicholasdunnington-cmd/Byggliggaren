import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { createHash, randomBytes, timingSafeEqual } from "crypto";

// TIMTILLFÄLLIG sondering – tas bort.
export const skvEncodingReport = createServerFn({ method: "GET" }).handler(async () => {
  const s = "Ab Entreprenör";
  const hex = (b: ArrayLike<number> | Uint8Array) =>
    Array.from(b as ArrayLike<number>, (x) => (x as number).toString(16).padStart(2, "0")).join("");
  const te = new TextEncoder().encode(s);
  const buf = Buffer.from(s, "utf8");
  const blob = new Blob([s], { type: "text/plain" });
  const blobBytes = new Uint8Array(await blob.arrayBuffer());
  return {
    wanted: Buffer.from(new TextEncoder().encode(s)).toString("hex"),
    textEncoder: hex(te),
    buffer: hex(buf),
    blob: hex(blobBytes),
    hasBlob: typeof Blob !== "undefined",
  };
});

import {
  buildSkvXml,
  skvFilename,
  type SkvAudit,
  type SkvCheckIn,
  type SkvExportMode,
  type SkvProject,
} from "@/lib/skv-xml";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // utan 0/O/I/1
function generatePassword(len = 5): string {
  const bytes = randomBytes(len);
  let out = "";
  for (let i = 0; i < len; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

function hashPassword(password: string, salt: string): string {
  return createHash("sha256").update(`${salt}:${password}`).digest("hex");
}

const MODES: SkvExportMode[] = ["total", "period", "snapshot"];

/**
 * Skapar en delningslänk åt Skatteverket.
 *
 * XML:en byggs här på servern ur databasen – inte ur en sträng klienten skickar in.
 * Det ger samma fil som nedladdningsknappen, och tecknen (å/ä/ö) blir aldrig
 * felkodade på vägen.
 */
export const createSkvShare = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string; mode?: string; from?: string; to?: string }) => {
    if (!/^[a-f0-9-]{36}$/.test(data.projectId)) throw new Error("Invalid projectId");
    const mode = (data.mode ?? "total") as SkvExportMode;
    if (!MODES.includes(mode)) throw new Error("Ogiltigt läge");
    if (mode === "period" && !(data.from && data.to)) throw new Error("Ange från- och till-datum");
    return { projectId: data.projectId, mode, from: data.from, to: data.to };
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    // Bekräfta åtkomst via användarens egen session (RLS).
    const { data: project, error: projErr } = await supabase
      .from("projects")
      .select("id, name, address, city, skv_id, org_nr, byggherre, huvudentreprenor")
      .eq("id", data.projectId)
      .maybeSingle();
    if (projErr || !project) throw new Error("Project not found");

    const { data: rows, error: rowsErr } = await supabaseAdmin
      .from("check_ins")
      .select(
        "id, ts, type, employee_id, employees(name, personal_number, companies(name, org_nr))",
      )
      .eq("project_id", data.projectId)
      .order("ts", { ascending: false })
      .limit(1000);
    if (rowsErr) throw new Error(rowsErr.message);

    const { data: auditRows, error: auditErr } = await supabaseAdmin
      .from("check_in_audits" as any)
      .select("*")
      .eq("project_id", data.projectId)
      .order("created_at", { ascending: true })
      .limit(2000);
    if (auditErr) throw new Error(auditErr.message);

    const editors = [...new Set((auditRows ?? []).map((r: any) => r.edited_by).filter(Boolean))];
    let names = new Map<string, { full_name: string | null; email: string | null }>();
    if (editors.length) {
      const { data: profiles } = await supabaseAdmin
        .from("profiles")
        .select("id, full_name, email")
        .in("id", editors);
      names = new Map(
        (profiles ?? []).map((p: any) => [p.id, { full_name: p.full_name, email: p.email }]),
      );
    }
    const audits: SkvAudit[] = (auditRows ?? []).map((r: any) => ({
      ...r,
      editor_name: names.get(r.edited_by)?.full_name ?? names.get(r.edited_by)?.email ?? null,
      editor_identity: names.get(r.edited_by)?.email ?? null,
    }));

    const xml = buildSkvXml(project as SkvProject, (rows ?? []) as SkvCheckIn[], {
      mode: data.mode,
      ...(data.mode === "period" ? { from: data.from, to: data.to } : {}),
      audits,
    });
    const filename = skvFilename(project as Pick<SkvProject, "skv_id">);

    // TIMTILLFÄLLIG sondering – tas bort.
    const dbgIdx = xml.indexOf("Entrepren");
    const dbgSlice = xml.slice(dbgIdx, dbgIdx + 14);
    console.log("SKVDBG str:", Buffer.from(dbgSlice, "utf8").toString("hex"));
    console.log("SKVDBG enc:", Buffer.from(new TextEncoder().encode(dbgSlice)).toString("hex"));

    const id = crypto.randomUUID();
    const password = generatePassword(5);
    const path = `${userId}/${id}/${filename}`;

    // Binär body – undviker att texten kodas om på vägen.
    const bytes = new TextEncoder().encode(xml);
    const { error: upErr } = await supabaseAdmin.storage
      .from("skv-exports")
      .upload(path, bytes, {
        contentType: "application/xml",
        upsert: false,
      });
    if (upErr) throw new Error(upErr.message);

    // TIMTILLFÄLLIG sondering – läs tillbaka de lagrade bytesen.
    const { data: backBlob } = await supabaseAdmin.storage.from("skv-exports").download(path);
    if (backBlob) {
      const back = new Uint8Array(await backBlob.arrayBuffer());
      const marker = new TextEncoder().encode("Entrepren");
      let at = -1;
      for (let i = 0; i + marker.length <= back.length; i++) {
        let ok = true;
        for (let j = 0; j < marker.length; j++)
          if (back[i + j] !== marker[j]) {
            ok = false;
            break;
          }
        if (ok) {
          at = i;
          break;
        }
      }
      console.log(
        "SKVDBG back:",
        at >= 0 ? Buffer.from(back.slice(at + marker.length, at + marker.length + 4)).toString("hex") : "not found",
      );
    }


    const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

    const { error: insErr } = await supabaseAdmin.from("skv_shares").insert({
      id,
      project_id: data.projectId,
      owner_id: userId,
      password_hash: hashPassword(password, id),
      file_path: path,
      expires_at: expiresAt,
    });
    if (insErr) {
      await supabaseAdmin.storage.from("skv-exports").remove([path]);
      throw new Error(insErr.message);
    }

    return { id, password, expiresAt, filename };
  });

export const downloadSkvShare = createServerFn({ method: "POST" })
  .inputValidator((data: { id: string; password: string }) => {
    if (!/^[a-f0-9-]{36}$/.test(data.id)) throw new Error("Ogiltig länk");
    if (typeof data.password !== "string" || data.password.length < 3 || data.password.length > 20) {
      throw new Error("Ogiltigt lösenord");
    }
    return data;
  })
  .handler(async ({ data }) => {
    const { data: share, error } = await supabaseAdmin
      .from("skv_shares")
      .select("id, password_hash, file_path, expires_at")
      .eq("id", data.id)
      .maybeSingle();
    if (error || !share) throw new Error("Länken finns inte");

    if (new Date(share.expires_at as string).getTime() < Date.now()) {
      throw new Error("Länken har gått ut");
    }

    const expected = Buffer.from(share.password_hash as string, "hex");
    const got = Buffer.from(hashPassword(data.password.toUpperCase(), share.id as string), "hex");
    if (expected.length !== got.length || !timingSafeEqual(expected, got)) {
      throw new Error("Fel lösenord");
    }

    const { data: signed, error: signErr } = await supabaseAdmin.storage
      .from("skv-exports")
      .createSignedUrl(share.file_path as string, 300);
    if (signErr || !signed) throw new Error("Kunde inte hämta filen");

    return { url: signed.signedUrl };
  });
