import { TODAY } from '../data/company';
import type { Quarter } from '../types';

const ms = (iso: string) => Date.parse(iso.slice(0, 10) + 'T00:00:00Z');
export const daysBetween = (from: string, to: string) => Math.round((ms(to) - ms(from)) / 86_400_000);
export const addDays = (iso: string, n: number) => new Date(ms(iso) + n * 86_400_000).toISOString().slice(0, 10);
export const daysSince = (iso: string) => daysBetween(iso, TODAY);
export const daysUntil = (iso: string) => daysBetween(TODAY, iso);
export const quarterOf = (iso: string): Quarter => `${iso.slice(0, 4)}-Q${Math.floor((Number(iso.slice(5, 7)) - 1) / 3) + 1}`;
export const quarterLabel = (q: Quarter) => `${q.slice(5)} ${q.slice(0, 4)}`;
export function shiftQuarter(q: Quarter, n: number): Quarter {
  const i = Number(q.slice(0, 4)) * 4 + Number(q.slice(6)) - 1 + n;
  return `${Math.floor(i / 4)}-Q${(i % 4) + 1}`;
}
export const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(ms(s));
