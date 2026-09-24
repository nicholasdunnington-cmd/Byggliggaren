import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { createHash, randomBytes, timingSafeEqual } from "crypto";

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

export const createSkvShare = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string; xml: string; filename: string }) => {
    if (!/^[a-f0-9-]{36}$/.test(data.projectId)) throw new Error("Invalid projectId");
    if (typeof data.xml !== "string" || data.xml.length === 0 || data.xml.length > 10_000_000) {
      throw new Error("Invalid xml");
    }
    if (!/^[a-zA-Z0-9_.-]{1,100}$/.test(data.filename)) throw new Error("Invalid filename");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    // Bekräfta ägarskap
    const { data: project, error: projErr } = await supabase
      .from("projects")
      .select("id, owner_id")
      .eq("id", data.projectId)
      .maybeSingle();
    if (projErr || !project) throw new Error("Project not found");

    const id = crypto.randomUUID();
    const password = generatePassword(5);
    const path = `${userId}/${id}/${data.filename}`;

    // Binär body (inte Blob) – annars kan texten bli teckenkodad en gång för
    // mycket i servermiljön, så att å/ä/ö blir "Ã¥" i filen Skatteverket får.
    const bytes = new TextEncoder().encode(data.xml);
    const { error: upErr } = await supabaseAdmin.storage
      .from("skv-exports")
      .upload(path, bytes, {
        contentType: "application/xml",
        upsert: false,
      });
    if (upErr) throw new Error(upErr.message);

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

    return { id, password, expiresAt };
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
