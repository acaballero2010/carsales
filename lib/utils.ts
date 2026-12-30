import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number): string {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 0,
  }).format(price);
}

export function formatMileage(mileageKm: number): string {
  return `${new Intl.NumberFormat("en-PH").format(mileageKm)} km`;
}

export function getCodingDay(
  vinOrStock: string,
  fuelType: string
): { label: string; isExempt: boolean } {
  if (fuelType === "Hybrid" || fuelType === "Electric") {
    return { label: "Coding Exempt (EVIDA)", isExempt: true };
  }
  const digits = vinOrStock.replace(/\D/g, "");
  const lastDigit = digits.length > 0 ? Number(digits[digits.length - 1]) : 1;
  const map: Record<number, string> = {
    1: "Mon Coding",
    2: "Mon Coding",
    3: "Tue Coding",
    4: "Tue Coding",
    5: "Wed Coding",
    6: "Wed Coding",
    7: "Thu Coding",
    8: "Thu Coding",
    9: "Fri Coding",
    0: "Fri Coding",
  };
  return { label: map[lastDigit] || "Mon Coding", isExempt: false };
}

export function calculateMonthlyPayment(
  price: number,
  downPayment: number,
  termMonths: number,
  annualRatePercent: number
): {
  monthlyPayment: number;
  loanAmount: number;
  totalInterest: number;
  totalCost: number;
} {
  const loanAmount = Math.max(0, price - downPayment);
  if (loanAmount === 0 || termMonths <= 0) {
    return {
      monthlyPayment: 0,
      loanAmount: 0,
      totalInterest: 0,
      totalCost: downPayment,
    };
  }

  const monthlyRate = annualRatePercent / 100 / 12;
  let monthlyPayment: number;

  if (monthlyRate === 0) {
    monthlyPayment = loanAmount / termMonths;
  } else {
    const factor = Math.pow(1 + monthlyRate, termMonths);
    monthlyPayment = (loanAmount * (monthlyRate * factor)) / (factor - 1);
  }

  const totalPayments = monthlyPayment * termMonths;
  const totalInterest = Math.max(0, totalPayments - loanAmount);
  const totalCost = downPayment + totalPayments;

  return {
    monthlyPayment: Math.round(monthlyPayment),
    loanAmount: Math.round(loanAmount),
    totalInterest: Math.round(totalInterest),
    totalCost: Math.round(totalCost),
  };
}
