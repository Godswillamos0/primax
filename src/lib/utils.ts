import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const money = (n: number) => `$${n.toFixed(2)}`;
export const priceLabel = (price: number) => (price === 0 ? 'FREE' : money(price));
