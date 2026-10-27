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
  // Wallet extensions inject this assignment into the document; this app never
  // accesses ethereum. Require an inline document frame, not an app bundle.
  if (message === "undefined is not an object (evaluating 'window.ethereum.selectedAddress = undefined')" &&
      input.source === "window.error" &&
      /^https?:\/\/[^\s]+:1:\d+$/.test(input.reason ?? "") &&
      /^global code@https?:\/\/[^\s]+:1:\d+\s*$/.test(input.stack ?? "")) {
    return true;
  }
  return /^Cannot redefine property: browserAction$/.test(message) &&
    /UtilityScript\.(evaluate|<anonymous>)/.test(input.stack ?? "");
}