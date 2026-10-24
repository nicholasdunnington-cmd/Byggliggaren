/** Shared by reporting and admin reads so older clients cannot reintroduce noise. */
export type ErrorLogInput = {
  message: string;
  source?: string | null;
  reason?: string | null;
  stack?: string | null;
};

export function isHarmlessError(input: ErrorLogInput): boolean {
  const message = input.message.trim();
  if (/^ResizeObserver loop (completed with undelivered notifications|limit exceeded)\.?$/i.test(message)) {
    return true;
  }
  // Denying access is an expected user choice; other camera failures remain actionable.
  if (input.source === "qr-scanner" && message === "QR camera start failed" &&
      /^NotAllowedError:\s*(Permission denied|Permission dismissed|The request is not allowed by the user agent.*)\.?$/i.test(input.reason ?? "")) {
    return true;
  }
  // Confirmed injected browser tooling, not an application property assignment.
  return /^Cannot redefine property: browserAction$/.test(message) &&
    /UtilityScript\.(evaluate|<anonymous>)/.test(input.stack ?? "");
}