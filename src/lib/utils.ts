import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** class names, merged the way shadcn and 21st.dev components expect */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** clamp a number into a range */
export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/** a stable pick from a list, so the same input always lands on the same item */
export function pickBy<T>(list: readonly T[], seed: string): T {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return list[Math.abs(h) % list.length] as T;
}
