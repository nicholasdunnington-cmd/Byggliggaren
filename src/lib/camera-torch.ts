/** Browser-safe: telefonens lampa under skanning. Knappen visas bara där kameran rapporterar att lampan går att styra. */
type TorchTrack = Pick<MediaStreamTrack, "applyConstraints"> & { getCapabilities?: () => MediaTrackCapabilities };

export function torchSupported(track: TorchTrack | null | undefined): boolean {
  try {
    return (track?.getCapabilities?.() as { torch?: unknown } | undefined)?.torch === true;
  } catch {
    return false;
  }
}

/** Returnerar lampans läge efter försöket; vid fel är den oförändrad. */
export async function setTorch(track: TorchTrack | null | undefined, on: boolean, previous: boolean): Promise<boolean> {
  if (!track) return previous;
  try {
    await track.applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] });
    return on;
  } catch {
    return previous;
  }
}
