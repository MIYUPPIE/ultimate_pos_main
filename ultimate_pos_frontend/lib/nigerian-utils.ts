// ============================================================================
// Nigerian Localization Utilities for Ultimate POS
// ============================================================================

import { NIGERIAN_CURRENCY } from "./types";

// ============================================================================
// Currency Formatting
// ============================================================================

/**
 * Format amount in Nigerian Naira
 * @param amount - The amount to format
 * @param includeSymbol - Whether to include the ₦ symbol (default: true)
 * @returns Formatted currency string
 * @example formatNaira(1234.56) => "₦1,234.56"
 */
export function formatNaira(amount: number | string, includeSymbol = true): string {
  const numAmount = typeof amount === "string" ? parseFloat(amount) : amount;
  
  if (isNaN(numAmount)) return includeSymbol ? "₦0.00" : "0.00";
  
  const formatted = new Intl.NumberFormat("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numAmount);
  
  return includeSymbol ? `₦${formatted}` : formatted;
}

/**
 * Parse Naira string to number
 * @param nairaString - String like "₦1,234.56" or "1234.56"
 * @returns Parsed number
 */
export function parseNaira(nairaString: string): number {
  const cleaned = nairaString.replace(/[₦,]/g, "").trim();
  return parseFloat(cleaned) || 0;
}

// ============================================================================
// Phone Number Formatting
// ============================================================================

/**
 * Format Nigerian phone number
 * @param phone - Phone number in various formats
 * @returns Formatted phone number
 * @example formatNigerianPhone("08012345678") => "+234 801 234 5678"
 */
export function formatNigerianPhone(phone: string): string {
  if (!phone) return "";
  
  // Remove all non-digit characters
  const cleaned = phone.replace(/\D/g, "");
  
  // Handle different input formats
  let phoneDigits = cleaned;
  
  // If starts with 234, remove it (country code)
  if (phoneDigits.startsWith("234")) {
    phoneDigits = phoneDigits.slice(3);
  }
  
  // If starts with 0, remove it
  if (phoneDigits.startsWith("0")) {
    phoneDigits = phoneDigits.slice(1);
  }
  
  // Should have 10 digits now
  if (phoneDigits.length !== 10) {
    return phone; // Return original if invalid
  }
  
  // Format as +234 XXX XXX XXXX
  return `+234 ${phoneDigits.slice(0, 3)} ${phoneDigits.slice(3, 6)} ${phoneDigits.slice(6)}`;
}

/**
 * Validate Nigerian phone number
 * @param phone - Phone number to validate
 * @returns true if valid
 */
export function validateNigerianPhone(phone: string): boolean {
  if (!phone) return false;
  
  const cleaned = phone.replace(/\D/g, "");
  
  // Check if it's a valid Nigerian number
  // Should be 11 digits starting with 0, or 10 digits, or 13 digits starting with 234
  if (cleaned.length === 11 && cleaned.startsWith("0")) {
    return true;
  }
  if (cleaned.length === 10) {
    return true;
  }
  if (cleaned.length === 13 && cleaned.startsWith("234")) {
    return true;
  }
  
  return false;
}

/**
 * Normalize Nigerian phone number to international format
 * @param phone - Phone number in any format
 * @returns Phone number in +234XXXXXXXXXX format
 */
export function normalizeNigerianPhone(phone: string): string {
  if (!phone) return "";
  
  const cleaned = phone.replace(/\D/g, "");
  let phoneDigits = cleaned;
  
  if (phoneDigits.startsWith("234")) {
    return `+${phoneDigits}`;
  }
  
  if (phoneDigits.startsWith("0")) {
    phoneDigits = phoneDigits.slice(1);
  }
  
  if (phoneDigits.length === 10) {
    return `+234${phoneDigits}`;
  }
  
  return phone;
}

// ============================================================================
// Tax/VAT Calculations (Nigeria VAT is 7.5%)
// ============================================================================

export const NIGERIA_VAT_RATE = 7.5;

/**
 * Calculate VAT amount
 * @param amount - Base amount
 * @param vatRate - VAT rate (default: 7.5%)
 * @returns VAT amount
 */
export function calculateVAT(amount: number, vatRate: number = NIGERIA_VAT_RATE): number {
  return (amount * vatRate) / 100;
}

/**
 * Calculate total including VAT
 * @param amount - Base amount
 * @param vatRate - VAT rate (default: 7.5%)
 * @returns Total amount including VAT
 */
export function calculateTotalWithVAT(amount: number, vatRate: number = NIGERIA_VAT_RATE): number {
  return amount + calculateVAT(amount, vatRate);
}

/**
 * Extract base amount from total (removing VAT)
 * @param totalAmount - Total amount including VAT
 * @param vatRate - VAT rate (default: 7.5%)
 * @returns Base amount without VAT
 */
export function extractBaseAmount(totalAmount: number, vatRate: number = NIGERIA_VAT_RATE): number {
  return totalAmount / (1 + vatRate / 100);
}

// ============================================================================
// Bank Account Validation (Nigerian NUBAN)
// ============================================================================

/**
 * Validate Nigerian NUBAN (10-digit account number)
 * @param accountNumber - Account number to validate
 * @returns true if valid
 */
export function validateNUBAN(accountNumber: string): boolean {
  if (!accountNumber) return false;
  const cleaned = accountNumber.replace(/\D/g, "");
  return cleaned.length === 10;
}

/**
 * Format Nigerian bank account number
 * @param accountNumber - Account number
 * @returns Formatted account number (XXXX-XXXX-XX)
 */
export function formatBankAccount(accountNumber: string): string {
  if (!accountNumber) return "";
  const cleaned = accountNumber.replace(/\D/g, "");
  if (cleaned.length !== 10) return accountNumber;
  return `${cleaned.slice(0, 4)}-${cleaned.slice(4, 8)}-${cleaned.slice(8)}`;
}

// ============================================================================
// Nigerian States
// ============================================================================

export const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue",
  "Borno", "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu",
  "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi",
  "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo",
  "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara", "FCT (Abuja)"
] as const;

export type NigerianState = typeof NIGERIAN_STATES[number];

// ============================================================================
// Popular Nigerian Banks
// ============================================================================

export const NIGERIAN_BANKS = [
  { code: "044", name: "Access Bank" },
  { code: "063", name: "Access Bank (Diamond)" },
  { code: "050", name: "Ecobank Nigeria" },
  { code: "070", name: "Fidelity Bank" },
  { code: "011", name: "First Bank of Nigeria" },
  { code: "214", name: "First City Monument Bank" },
  { code: "058", name: "Guaranty Trust Bank" },
  { code: "030", name: "Heritage Bank" },
  { code: "301", name: "Jaiz Bank" },
  { code: "082", name: "Keystone Bank" },
  { code: "526", name: "Parallex Bank" },
  { code: "076", name: "Polaris Bank" },
  { code: "101", name: "Providus Bank" },
  { code: "221", name: "Stanbic IBTC Bank" },
  { code: "068", name: "Standard Chartered Bank" },
  { code: "232", name: "Sterling Bank" },
  { code: "100", name: "Suntrust Bank" },
  { code: "032", name: "Union Bank of Nigeria" },
  { code: "033", name: "United Bank For Africa" },
  { code: "215", name: "Unity Bank" },
  { code: "035", name: "Wema Bank" },
  { code: "057", name: "Zenith Bank" },
] as const;

// ============================================================================
// Date/Time Formatting for Nigerian Timezone (WAT - UTC+1)
// ============================================================================

/**
 * Format date to Nigerian timezone
 * @param date - Date to format
 * @param format - Format type (default: "full")
 * @returns Formatted date string
 */
export function formatNigerianDate(
  date: Date | string,
  format: "full" | "short" | "time" = "full"
): string {
  const dateObj = typeof date === "string" ? new Date(date) : date;
  
  const options: Intl.DateTimeFormatOptions = {
    timeZone: "Africa/Lagos",
    ...(format === "full" && {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
    ...(format === "short" && {
      year: "numeric",
      month: "short",
      day: "numeric",
    }),
    ...(format === "time" && {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }),
  };
  
  return new Intl.DateTimeFormat("en-NG", options).format(dateObj);
}

// ============================================================================
// Business Hours (Common Nigerian business hours)
// ============================================================================

export const NIGERIAN_BUSINESS_HOURS = {
  weekdays: {
    open: "08:00",
    close: "17:00",
  },
  saturday: {
    open: "09:00",
    close: "14:00",
  },
  sunday: {
    open: null,
    close: null,
  },
} as const;

// ============================================================================
// Common Nigerian Payment Terms
// ============================================================================

export const NIGERIAN_PAYMENT_TERMS = [
  { value: "cash", label: "Cash" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "pos", label: "POS (Card Payment)" },
  { value: "ussd", label: "USSD (*code#)" },
  { value: "online", label: "Online Payment" },
  { value: "credit_7", label: "7 Days Credit" },
  { value: "credit_14", label: "14 Days Credit" },
  { value: "credit_30", label: "30 Days Credit" },
] as const;

// ============================================================================
// Utility: Check if business is open
// ============================================================================

export function isBusinessOpen(now: Date = new Date()): boolean {
  const day = now.getDay(); // 0 = Sunday, 6 = Saturday
  const time = now.toLocaleTimeString("en-NG", {
    timeZone: "Africa/Lagos",
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
  });
  
  if (day === 0) return false; // Sunday
  
  if (day === 6) {
    // Saturday
    return time >= "09:00" && time < "14:00";
  }
  
  // Weekdays
  return time >= "08:00" && time < "17:00";
}

// ============================================================================
// Export Currency Info
// ============================================================================

export { NIGERIAN_CURRENCY };
