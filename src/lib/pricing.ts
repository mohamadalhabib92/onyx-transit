import { fmtMoney, fmtNumber } from '@/kit/format';

/** Estimation de prix 100 % locale (aucune API payante). Tarifs indicatifs de démonstration. */
export type CategoryId = 'business' | 'first' | 'van';
export type Category = { id: CategoryId; name: string; desc: string; seats: number; bags: number; base: number; perKm: number; perMin: number; min: number; icon: 'car-sport' | 'diamond' | 'bus' };

export const CATEGORIES: Category[] = [
  { id: 'business', name: 'Business', desc: 'Berline premium, chauffeur en tenue', seats: 3, bags: 2, base: 12, perKm: 3.6, perMin: 0.9, min: 35, icon: 'car-sport' },
  { id: 'first', name: 'First', desc: 'Berline haut de gamme, eau & Wi-Fi', seats: 3, bags: 2, base: 18, perKm: 4.8, perMin: 1.2, min: 55, icon: 'diamond' },
  { id: 'van', name: 'Van VIP', desc: 'Jusqu’à 6 passagers, bagages', seats: 6, bags: 6, base: 15, perKm: 4.2, perMin: 1.0, min: 45, icon: 'bus' },
];

export type LatLon = { lat: number; lon: number };

export function haversineKm(a: LatLon, b: LatLon): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Distance routière ≈ vol d’oiseau × 1,3 ; vitesse urbaine moyenne 30 km/h. */
export function estimate(a: LatLon, b: LatLon, cat: Category) {
  const km = Math.max(0.8, haversineKm(a, b) * 1.3);
  const min = Math.max(4, Math.round((km / 30) * 60));
  const raw = cat.base + km * cat.perKm + min * cat.perMin;
  const price = Math.max(cat.min, Math.round(raw * 2) / 2);
  return { km: Math.round(km * 10) / 10, min, price, low: Math.round(price * 0.92), high: Math.round(price * 1.12) };
}

/** Plafond annoncé au client : le prix déjà calculé, pas la borne haute indicative. */
export function announcedMaximum(quote: { price: number }): number {
  return quote.price;
}

export type FareLine = { label: string; amount: number };

function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Lignes du prix annoncé. La somme égale `total` (le plafond déjà calculé).
 * L’écart éventuel est le minimum ou l’arrondi au demi-franc, pas un nouveau tarif.
 */
export function fareBreakdown(cat: Category, km: number, minutes: number, total: number): { lines: FareLine[]; total: number } {
  const lines: FareLine[] = [
    { label: 'Prise en charge', amount: roundMoney(cat.base) },
    { label: `Distance (${fmtNumber(km, 1)} km)`, amount: roundMoney(km * cat.perKm) },
    { label: `Temps (${minutes} min)`, amount: roundMoney(minutes * cat.perMin) },
  ];
  const sum = roundMoney(lines.reduce((acc, line) => acc + line.amount, 0));
  const gap = roundMoney(total - sum);
  if (gap !== 0) {
    lines.push({ label: gap > 0 ? 'Complément pour atteindre le plafond' : 'Ajustement d’arrondi', amount: gap });
  }
  return { lines, total: roundMoney(total) };
}

/** Texte du détail, identique à l’écran et au fichier reçu. */
export function fareBlockText(cat: Category, km: number, minutes: number, total: number, currency: string): string[] {
  const fare = fareBreakdown(cat, km, minutes, total);
  return [...fare.lines.map((line) => `${line.label} : ${fmtMoney(line.amount, currency)}`), `Prix maximum annoncé : ${fmtMoney(fare.total, currency)}`];
}
