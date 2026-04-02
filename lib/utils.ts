import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number | string | { toString(): string }): string {
  const num = typeof amount === "number" ? amount : parseFloat(amount.toString());
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(num);
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}min` : `${h}h`;
}

export function generateReferralCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export function getMemberLevelLabel(level: string): string {
  const labels: Record<string, string> = {
    REGULAR: "Regular",
    SILVER: "Silver",
    GOLD: "Gold",
    DIAMOND: "Diamond",
  };
  return labels[level] ?? level;
}

export function getMemberLevelThreshold(level: string): number {
  const thresholds: Record<string, number> = {
    SILVER: 200,
    GOLD: 500,
    DIAMOND: 1000,
  };
  return thresholds[level] ?? 0;
}

export function computeMemberLevel(totalSpent: number): string {
  if (totalSpent >= 1000) return "DIAMOND";
  if (totalSpent >= 500) return "GOLD";
  if (totalSpent >= 200) return "SILVER";
  return "REGULAR";
}

export function getMemberDiscount(level: string): number {
  const discounts: Record<string, number> = {
    REGULAR: 0,
    SILVER: 0.1,
    GOLD: 0.15,
    DIAMOND: 0.2,
  };
  return discounts[level] ?? 0;
}
