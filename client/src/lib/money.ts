// Shared money/time formatting helpers (client-side).
export const RATE_FALLBACK = 109;

/** paise → "₹1,234.00" */
export function inr(paise: number): string {
  const v = paise / 100;
  return "₹" + v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** cents (of USDT) → "12.50" */
export function usdt(cents: number): string {
  const v = cents / 100;
  return v.toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

export function shortDate(d: string | Date | null | undefined): string {
  if (!d) return "—";
  const dt = typeof d === "string" ? new Date(d) : d;
  return dt.toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

export type Status = "pending" | "success" | "failed" | string;

export function statusLabel(s: Status): string {
  if (s === "success") return "Success";
  if (s === "failed") return "Failed";
  if (s === "pending_otp") return "OTP pending";
  if (s === "otp_sent") return "OTP sent";
  if (s === "pending") return "Pending";
  return s;
}
