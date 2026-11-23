import { iso, shiftDay, stepKcal, sum, dayBurn, bmr } from './calc';
import { day, loadMany, profile, save, wlog } from './store';

/*
 * Echter Verbrauch aus Gewichtsverlauf und gegessenen Kalorien (Energiebilanz, wie MacroFactor).
 * Idee: Verbrauch = Schnitt gegessen − Gewichtstrend pro Tag × 7.700 kcal/kg.
 * Fenster: die letzten 21 Tage. Gezählt werden nur vollständig eingetragene Tage (mindestens 800 kcal).
 * Der Gewichtstrend ist die Steigung einer Ausgleichsgeraden durch alle Messungen im Fenster,
 * so gleichen sich Schwankungen durch Wasser und Salz aus.
 */
export const WINDOW = 21;
export const NEED_DAYS = 10;
export const NEED_WEIGHS = 6;
const KCAL_PER_KG = 7700;

export type Expenditure = {
  ok: boolean; days: number; weighs: number;
  tdee?: number;        // gemessener Verbrauch pro Tag
  intake?: number;      // Schnitt gegessen an eingetragenen Tagen
  trendKgWeek?: number; // Gewichtstrend pro Woche
  formula?: number;     // Vergleich: Formel inkl. Schritte und Training im Schnitt
};

export async function computeExpenditure(today = iso(new Date())): Promise<Expenditure> {
  const dates = Array.from({ length: WINDOW }, (_, i) => shiftDay(today, i - WINDOW));
  await loadMany(dates.map((d) => 'day-' + d));
  const p = profile(), W = wlog().w;
  const logged = dates.map((d) => ({ d, x: day(d) })).filter(({ x }) => sum(x.meals).k >= 800);
  const weighs = dates.map((d, i) => ({ i, w: W[d] })).filter((x) => x.w != null) as { i: number; w: number }[];
  const res: Expenditure = { ok: false, days: logged.length, weighs: weighs.length };
  const span = weighs.length ? weighs[weighs.length - 1].i - weighs[0].i : 0;
  if (logged.length < NEED_DAYS || weighs.length < NEED_WEIGHS || span < 10) return res;
  // Steigung der Ausgleichsgeraden (kg pro Tag)
  const n = weighs.length, mx = weighs.reduce((a, x) => a + x.i, 0) / n, my = weighs.reduce((a, x) => a + x.w, 0) / n;
  const slope = weighs.reduce((a, x) => a + (x.i - mx) * (x.w - my), 0) / weighs.reduce((a, x) => a + (x.i - mx) ** 2, 0);
  const intake = logged.reduce((a, { x }) => a + sum(x.meals).k, 0) / logged.length;
  const tdee = Math.min(4500, Math.max(1500, intake - slope * KCAL_PER_KG));
  const formula = logged.reduce((a, { x }) => a + bmr(p) * p.activity + stepKcal(p, x.steps) + dayBurn(x), 0) / logged.length;
  return { ok: true, days: logged.length, weighs: n, tdee, intake, trendKgWeek: slope * 7, formula };
}

/** Rechnet neu und legt das Ergebnis im Profil ab, damit das Tagesziel es nutzen kann. */
export async function refreshExpenditure(): Promise<Expenditure> {
  const r = await computeExpenditure();
  const p = profile();
  const v = r.ok ? Math.round(r.tdee!) : undefined;
  if (p.tdee !== v) { p.tdee = v; save('profile'); }
  return r;
}
