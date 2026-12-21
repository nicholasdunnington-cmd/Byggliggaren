/** Browser-safe rules for Entreprenadkoll's photos: the job's own pictures and the ones attached to an addition (ÄTA). */
export const EK_JOB_PHOTOS = 12;
export const EK_CHANGE_PHOTOS = 4;
/** Photos are shrunk in the phone before upload, so each one stays around a few hundred kilobytes. */
export const EK_PHOTO_MAX_SIDE = 1600;
export const EK_PHOTO_BUCKET = "ek-receipts";

export type EkPhotoKind = "jobb" | "ata";
export const photoLimit = (kind: EkPhotoKind) => kind === "ata" ? EK_CHANGE_PHOTOS : EK_JOB_PHOTOS;
export const photoFolder = (ownerId: string, jobId: string, kind: EkPhotoKind) => `${ownerId}/${jobId}/${kind}/`;

/**
 * Only files in the job's own folder count. The customer's page signs these paths with full access, so a stored path
 * pointing anywhere else must never be followed.
 */
export function ownPhotoPaths(paths: unknown, ownerId: string, jobId: string, kind: EkPhotoKind): string[] {
  if (!Array.isArray(paths) || !ownerId || !jobId) return [];
  const folder = photoFolder(ownerId, jobId, kind);
  return paths.filter((path): path is string => typeof path === "string" && path.startsWith(folder) && /^[a-z0-9-]+\.[a-z0-9]{1,5}$/.test(path.slice(folder.length))).slice(0, photoLimit(kind));
}
