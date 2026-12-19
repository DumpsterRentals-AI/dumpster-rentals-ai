import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** A number with its noun: "3 ZIP codes", "1 ZIP code". */
export const countOf = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
