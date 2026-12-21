import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { EK_PHOTO_BUCKET, ownPhotoPaths } from "./ek-photos";

/**
 * Short-lived picture links for the addition behind a customer's link. Everything is read from the stored addition:
 * the request only carries the unguessable code, drafts show nothing and only files in the job's own folder are signed.
 */
export async function ekPublicChangePhotos(token: string): Promise<string[]> {
  const { data: change } = await supabaseAdmin.from("ek_changes").select("job_id, owner_id, status, photo_paths").eq("token", token).maybeSingle();
  if (!change || change.status === "utkast") return [];
  const paths = ownPhotoPaths(change.photo_paths, change.owner_id, change.job_id, "ata");
  if (paths.length === 0) return [];
  const { data } = await supabaseAdmin.storage.from(EK_PHOTO_BUCKET).createSignedUrls(paths, 3600);
  return (data ?? []).flatMap(item => item.signedUrl ? [item.signedUrl] : []);
}
