import type { PayUnitValue } from "@/shared/validations/capture";

const TOTAL_CUE_REGEX =
  /\b(in\s+total|total|lump\s*sum|all\s*in|keseluruhan|semua)\b|总共|一共/i;
const DAILY_CUE_REGEX =
  /\/\s*day\b|\bper\s+day\b|\/\s*hari\b|\bsehari\b|\bper\s+shift\b|\/\s*shift\b|一天|每天/i;
const HOURLY_CUE_REGEX =
  /\/\s*hr\b|\/\s*hrs\b|\/\s*hour\b|\bper\s+hour\b|\bper\s+hr\b|\bsejam\b|每小时|一小时/i;

export function detectPayUnitFromText(
  originalText?: string | null
): PayUnitValue | null {
  const text = originalText?.trim();
  if (!text) {
    return null;
  }

  if (TOTAL_CUE_REGEX.test(text)) {
    return "TOTAL";
  }
  if (DAILY_CUE_REGEX.test(text)) {
    return "DAILY";
  }
  if (HOURLY_CUE_REGEX.test(text)) {
    return "HOURLY";
  }

  return null;
}

export interface PayDisplayResult {
  unit: PayUnitValue;
  amount: number;
  label: string;
}

export function resolvePayDisplay({
  hourlyRate,
  totalPayment,
  payUnit,
  currency = "MYR",
  originalText,
  shiftDays = 1,
}: {
  hourlyRate?: number | null;
  totalPayment?: number | null;
  payUnit?: PayUnitValue | null;
  currency?: string;
  originalText?: string | null;
  shiftDays?: number;
}): PayDisplayResult | null {
  void shiftDays;

  const textUnit = detectPayUnitFromText(originalText);
  const unit: PayUnitValue =
    textUnit ??
    payUnit ??
    (hourlyRate !== null && hourlyRate !== undefined ? "HOURLY" : "TOTAL");

  const amount =
    unit === "HOURLY"
      ? (hourlyRate ?? totalPayment ?? null)
      : (totalPayment ?? hourlyRate ?? null);

  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return null;
  }

  const label =
    unit === "HOURLY"
      ? `${currency} ${amount}/hr`
      : unit === "DAILY"
        ? `${currency} ${amount}/day`
        : `${currency} ${amount} total`;

  return { unit, amount, label };
}
