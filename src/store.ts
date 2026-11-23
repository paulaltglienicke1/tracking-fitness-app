import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Day, Foods, Lists, Log, Profile, Train } from './types';

const P = 'fitapp:';
export const BASE = ['profile', 'foods', 'lists', 'train', 'log'];
const db: Record<string, any> = {};
const loaded = new Set<string>();
const timers: Record<string, ReturnType<typeof setTimeout>> = {};
const subs = new Set<() => void>();
let version = 0;
const emit = () => { version++; subs.forEach((f) => f()); };

function def(key: string): any {
  if (key.startsWith('day-')) return { steps: 0, meals: [], workout: [] } as Day;
  if (key === 'profile') return { set: false, sex: 'm', age: 30, weight: 75, height: 175, activity: 1.2, goal: 'hold', rate: 0.5 } as Profile;
  if (key === 'foods') return { items: [] } as Foods;
  if (key === 'lists') return { shop: [], notes: [] } as Lists;
  if (key === 'log') return { w: {} } as Log;
  return { plans: [], custom: [], last: {} } as Train;
}

/** Re-renders the calling component whenever stored data changes. */
export function useStore() {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => version, () => version);
}
export async function load(key: string, silent = false) {
  if (loaded.has(key)) return;
  try {
    const v = await AsyncStorage.getItem(P + key);
    db[key] = { ...def(key), ...(v ? JSON.parse(v) : {}) };
  } catch {
    db[key] = def(key);
  }
  loaded.add(key);
  if (!silent) emit();
}
/** Lädt viele Tage auf einmal (für den Verlauf) und meldet sich nur einmal. */
export async function loadMany(keys: string[]) {
  const todo = keys.filter((k) => !loaded.has(k));
  if (!todo.length) return;
  await Promise.all(todo.map((k) => load(k, true)));
  emit();
}
export const ready = (key: string) => loaded.has(key);
export function get<T>(key: string): T {
  if (!db[key]) db[key] = def(key);
  return db[key] as T;
}
/** Call after changing an object returned by get(). Writes to the phone shortly after. */
export function save(key: string) {
  emit();
  clearTimeout(timers[key]);
  timers[key] = setTimeout(() => {
    // Leere Tage nicht auf dem Handy ablegen (und alte leere Einträge entfernen)
    if (key.startsWith('day-') && isEmptyDay(db[key])) { AsyncStorage.removeItem(P + key).catch(() => {}); return; }
    AsyncStorage.setItem(P + key, JSON.stringify(db[key])).catch(() => {});
  }, 250);
}
export const profile = () => get<Profile>('profile');
export const foods = () => get<Foods>('foods');
export const lists = () => get<Lists>('lists');
export const train = () => get<Train>('train');
export const wlog = () => get<Log>('log');
export const day = (d: string) => get<Day>('day-' + d);
export const saveDay = (d: string) => save('day-' + d);

/** Ein Tag ohne Schritte, Essen, Training und Aktivitäten. */
export const isEmptyDay = (d: Partial<Day> | undefined) =>
  !d || (!d.steps && !(d.meals || []).length && !(d.workout || []).length && !(d.acts || []).length && !d.done);

export async function exportAll(): Promise<string> {
  const out: Record<string, any> = {};
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(P));
    for (const k of keys) { const v = await AsyncStorage.getItem(k); if (v) out[k.slice(P.length)] = JSON.parse(v); }
  } catch {}
  Object.keys(db).forEach((k) => { if (loaded.has(k)) out[k] = db[k]; });
  // Tage, die nur angesehen, aber nie befüllt wurden, nicht mitsichern
  Object.keys(out).forEach((k) => { if (k.startsWith('day-') && isEmptyDay(out[k])) delete out[k]; });
  return JSON.stringify(out);
}
export async function importAll(text: string): Promise<number> {
  const o = JSON.parse(text);
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('format');
  let n = 0;
  for (const k of Object.keys(o)) {
    if ((BASE.includes(k) || /^day-\d{4}-\d{2}-\d{2}$/.test(k)) && o[k] && typeof o[k] === 'object') {
      db[k] = { ...def(k), ...o[k] };
      loaded.add(k);
      await AsyncStorage.setItem(P + k, JSON.stringify(db[k]));
      n++;
    }
  }
  emit();
  return n;
}
