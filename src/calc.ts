import { Day, Macro, Profile } from './types';

export const num = (v: unknown) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
export const r0 = (x: number) => Math.round(x || 0);
export const n1 = (x: number) => String(Math.round((x || 0) * 10) / 10).replace('.', ',');
export const thousands = (x: number) => String(r0(x)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const iso = (d: Date) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const parseIso = (s: string) => { const p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
export const shortDate = (s: string) => { const d = parseIso(s); return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.'; };
export function dayLabel(s: string) {
  if (s === iso(new Date())) return 'Heute';
  const y = new Date(); y.setDate(y.getDate() - 1);
  if (s === iso(y)) return 'Gestern';
  return ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][parseIso(s).getDay()] + ', ' + shortDate(s);
}
export function shiftDay(s: string, n: number) { const d = parseIso(s); d.setDate(d.getDate() + n); return iso(d); }

/* Mifflin-St-Jeor */
export const bmr = (p: Profile) => 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'm' ? 5 : -161);
/* Netto-Gehkosten: ca. 0,5 kcal pro kg und km, Schrittlänge ca. 0,415 x Körpergröße */
export const stepKcal = (p: Profile, steps: number) => (steps || 0) * ((p.height / 100) * 0.415 / 1000) * 0.5 * p.weight;
/**
 * Krafttraining: MET-Werte aus dem Compendium of Physical Activities (3,5 locker, 5,0 normal, 6,0 hart).
 * Gezählt wird nur der Mehrverbrauch gegenüber Ruhe (MET - 1), weil der Ruheverbrauch schon im Tagesbedarf steckt.
 */
export const METS: [number, string][] = [[3.5, 'Locker'], [5, 'Normal'], [6, 'Hart']];
export const trainKcal = (p: Profile, minutes: number, met: number) => Math.max(0, (met - 1) * p.weight * (minutes / 60));
/** Verbrauch durch abgehaktes Krafttraining plus manuell eingetragene Aktivitäten an diesem Tag. */
export const actsKcal = (d: Day) => (d.acts || []).reduce((a, x) => a + (x.kcal || 0), 0);
export const dayBurn = (d: Day) => (d.done ? d.wkcal || 0 : 0) + actsKcal(d);
export function targets(p: Profile, steps: number, burn = 0) {
  const base = Math.max(0, bmr(p)) * p.activity;
  const adj = p.goal === 'lose' ? (-p.rate * 7700) / 7 : p.goal === 'gain' ? (p.rate * 7700) / 7 : 0;
  // Mit gemessenem Verbrauch: festes Tagesziel, Schritte und Training stecken dann schon im Messwert
  const measured = !!(p.adaptive && p.tdee);
  const goalBase = Math.max(1200, (measured ? p.tdee! : base) + adj);
  const sk = measured ? 0 : stepKcal(p, steps);
  const kcal = goalBase + sk + (measured ? 0 : burn);
  const prot = p.weight * (p.protKg || 2); // Eiweiß pro kg Körpergewicht, einstellbar, Standard 2 g
  const fat = (kcal * 0.27) / 9;
  const carb = Math.max(0, (kcal - prot * 4 - fat * 9) / 4);
  return { bmr: bmr(p), base, adj, goalBase, measured, floor: (measured ? p.tdee! : base) + adj < 1200, sk, tk: measured ? 0 : burn, kcal, p: prot, c: carb, f: fat };
}
type Amt = Macro & { unit: 'g' | 'portion'; amount: number; ml?: boolean; disp?: string };
export const fac = (e: Amt) => (e.unit === 'g' ? e.amount / 100 : e.amount);
export const etot = (e: Amt): Macro => { const x = fac(e); return { k: e.k * x, p: e.p * x, c: e.c * x, f: e.f * x }; };
export function sum(list: Amt[]): Macro {
  const t = { k: 0, p: 0, c: 0, f: 0 };
  list.forEach((e) => { const x = etot(e); t.k += x.k; t.p += x.p; t.c += x.c; t.f += x.f; });
  return t;
}
export const amountLabel = (e: Amt) => e.disp || (e.unit === 'g' ? n1(e.amount) + (e.ml ? ' ml' : ' g') : n1(e.amount) + (e.amount === 1 ? ' Portion' : ' Portionen'));
export const round1 = (x: number) => Math.round((x || 0) * 10) / 10;
export const macroLine = (t: Macro) => 'E ' + n1(t.p) + ' g · K ' + n1(t.c) + ' g · F ' + n1(t.f) + ' g';
