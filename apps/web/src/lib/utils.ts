import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency = "INR"): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(date: string | Date): string {
  return format(new Date(date), "dd MMM yyyy, hh:mm a");
}

export function formatRelativeDate(date: string | Date): string {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function maskAccountNumber(accountNumber: string): string {
  return "•••• " + accountNumber.slice(-4);
}

export function formatPhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, "");
  if (cleaned.length === 10) {
    return `+91 ${cleaned.slice(0, 5)} ${cleaned.slice(5)}`;
  }
  return phone;
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length) + "…";
}

export function buildPayflowUpiId(
  user?: { id?: string; phone?: string | null; email?: string | null } | null,
  walletId?: string | null,
): { upiId: string; cleanPhone: string } {
  if (!user) return { upiId: "", cleanPhone: "" };
  const normalizedPhone = (user.phone || "").replace(/^\+91/, "").replace(/\D/g, "");
  const walletSuffix = (walletId || user.id || "wallet").slice(-6);
  const identifier = normalizedPhone
    ? normalizedPhone
    : (user.email?.split("@")[0] || "user").toLowerCase().replace(/[^a-z0-9]/g, "");

  return {
    upiId: `${identifier}.${walletSuffix}@payflow`,
    cleanPhone: normalizedPhone,
  };
}

export function parseUpiPayload(raw: string): {
  isUpiUri: boolean;
  upiId: string;
  payeeName?: string;
  amount?: string;
  note?: string;
} {
  const trimmed = (raw || "").trim();
  if (!/^upi:\/\//i.test(trimmed)) {
    return { isUpiUri: false, upiId: trimmed };
  }
  const qIdx = trimmed.indexOf("?");
  if (qIdx === -1) {
    return { isUpiUri: true, upiId: "" };
  }
  const params = new URLSearchParams(trimmed.slice(qIdx + 1));
  return {
    isUpiUri: true,
    upiId: (params.get("pa") || "").trim(),
    payeeName: params.get("pn")?.trim() || undefined,
    amount: params.get("am")?.trim() || undefined,
    note: params.get("tn")?.trim() || undefined,
  };
}
