import { randomUuid } from "@/lib/random-uuid";
import { useId, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Camera, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { EK_PHOTO_BUCKET, EK_PHOTO_MAX_SIDE, photoFolder, photoLimit, type EkPhotoKind } from "@/lib/ek-photos";

/** A phone photo as a modest JPEG; the original is used when the browser cannot read it. */
async function shrinkPhoto(file: File): Promise<{ blob: Blob; type: string; ext: string }> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, EK_PHOTO_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("no canvas");
    context.fillStyle = "#ffffff"; context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
    const jpeg = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", 0.8));
    if (jpeg) return { blob: jpeg, type: "image/jpeg", ext: "jpg" };
  } catch { /* falls through to the original */ }
  const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "jpg";
  return { blob: file, type: file.type || "image/jpeg", ext };
}

export async function removeEkPhotos(paths: string[]) {
  if (paths.length > 0) await supabase.storage.from(EK_PHOTO_BUCKET).remove(paths).catch(() => undefined);
}

/** Thumbnails with an add button. Without `onChange` the photos are only shown. */
export function EkPhotos({ ownerId, jobId, kind, paths, onChange, name, busy = false }: { ownerId: string; jobId: string; kind: EkPhotoKind; paths: string[]; onChange?: (paths: string[]) => void; name: string; busy?: boolean }) {
  const [uploading, setUploading] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const max = photoLimit(kind);
  const { data: photos } = useQuery({
    queryKey: ["ek-photos", paths.join("|")],
    enabled: paths.length > 0,
    staleTime: 30 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(EK_PHOTO_BUCKET).createSignedUrls(paths, 3600);
      if (error) throw error;
      return data.flatMap(item => item.signedUrl && item.path ? [{ path: item.path, url: item.signedUrl }] : []);
    },
  });

  async function upload(files: FileList | null) {
    if (!files || files.length === 0 || !onChange) return;
    const room = max - paths.length;
    if (room <= 0) { toast.error(`Högst ${max} foton.`); return; }
    setUploading(true);
    const added: string[] = [];
    for (const item of Array.from(files).slice(0, room)) {
      const photo = await shrinkPhoto(item);
      const path = `${photoFolder(ownerId, jobId, kind)}${randomUuid()}.${photo.ext}`;
      const { error } = await supabase.storage.from(EK_PHOTO_BUCKET).upload(path, photo.blob, { contentType: photo.type });
      if (error) { toast.error("Ett foto kunde inte laddas upp. Försök igen."); continue; }
      added.push(path);
    }
    setUploading(false);
    if (file.current) file.current.value = "";
    if (files.length > room) toast.error(`Högst ${max} foton. Resten togs inte med.`);
    if (added.length > 0) onChange([...paths, ...added]);
  }
  async function remove(path: string) {
    if (!onChange) return;
    await removeEkPhotos([path]);
    onChange(paths.filter(item => item !== path));
  }

  return <div>
    {paths.length > 0 && <ul className="ek-photo-grid" aria-label={name}>{(photos ?? []).map((photo, index) => <li key={photo.path} className="relative">
      <a href={photo.url} target="_blank" rel="noreferrer"><img src={photo.url} alt={`${name} ${index + 1}`} loading="lazy" className="aspect-square w-full rounded-lg border border-border object-cover" /></a>
      {onChange && <button type="button" aria-label={`Ta bort ${name.toLowerCase()} ${index + 1}`} disabled={busy} className="absolute right-1 top-1 flex size-8 items-center justify-center rounded-full bg-background" onClick={() => { void remove(photo.path); }}><X size={16} /></button>}
    </li>)}</ul>}
    {onChange && paths.length < max && <>
      <input ref={file} type="file" accept="image/*" multiple className="sr-only" id={inputId} onChange={e => { void upload(e.target.files); }} />
      <label htmlFor={inputId} className="ha-secondary mt-2 w-full cursor-pointer"><Camera size={18} /> {uploading ? "Laddar upp…" : paths.length > 0 ? "Lägg till fler foton" : "Lägg till foto"}</label>
    </>}
  </div>;
}
