import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { num } from './calc';
import { FoodBase } from './types';

/* Open Food Facts: freie Produktdatenbank (ODbL). https://world.openfoodfacts.org */
export type OffFood = FoodBase & { serving: number; missing: boolean; off: true; code?: string };
const FIELDS = 'code,product_name,product_name_de,brands,nutriments,serving_quantity,serving_size,quantity,image_front_small_url';
const opts = (signal?: AbortSignal): RequestInit => ({
  signal,
  ...(Platform.OS === 'web' ? {} : { headers: { 'User-Agent': 'FitnessApp/1.0 (privat, nicht kommerziell)' } }),
});

/** Manche Felder kommen je nach Schnittstelle als Text, Liste oder pro Sprache. */
function text(v: any): string {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) return v.map(text).filter(Boolean).join(', ');
  if (typeof v === 'object') return text(v.de ?? v.main ?? v.en ?? Object.values(v)[0]);
  return String(v);
}

function toFood(p: any): OffFood {
  const n = p.nutriments || {};
  let k = n['energy-kcal_100g'];
  if (k == null && n.energy_100g != null) k = n.energy_100g / 4.184;
  let name = (text(p.product_name_de) || text(p.product_name)).trim() || 'Produkt ' + (p.code || '');
  const b = text(p.brands).split(',')[0].trim();
  if (b && !name.toLowerCase().includes(b.toLowerCase())) name = b + ' ' + name;
  // Getränke: Open Food Facts führt die Werte dann pro 100 ml
  const ml = /\d\s*(ml|cl|l)\b/i.test(text(p.serving_size) + ' ' + text(p.quantity));
  const serving = num(p.serving_quantity);
  const portions = [];
  if (serving > 0) portions.push({ label: 'Portion', g: serving });
  if (ml && serving !== 250) portions.push({ label: 'Glas', g: 250 });
  const img = typeof p.image_front_small_url === 'string' && p.image_front_small_url.startsWith('https://') ? p.image_front_small_url : undefined;
  return { name, code: p.code ? String(p.code) : undefined, unit: 'g', ml: ml || undefined, portions, img, k: Math.round(num(k)), p: num(n.proteins_100g), c: num(n.carbohydrates_100g), f: num(n.fat_100g), serving, missing: k == null, off: true };
}

/** Holt JSON mit Zeitlimit. Wirft bei Zeitüberschreitung oder Netzwerkfehler. */
async function getJson(url: string, ms: number, outer?: AbortSignal): Promise<any> {
  const ctl = new AbortController();
  const stop = () => ctl.abort();
  outer?.addEventListener('abort', stop);
  const timer = setTimeout(stop, ms);
  try {
    const r = await fetch(url, opts(ctl.signal));
    if (!r.ok) throw new Error('http ' + r.status);
    return await r.json();
  } finally {
    clearTimeout(timer);
    outer?.removeEventListener('abort', stop);
  }
}

/** null = nicht in der Datenbank. Wirft bei Netzwerkfehler. */
export async function offByBarcode(code: string): Promise<OffFood | null> {
  const url = 'https://world.openfoodfacts.org/api/v2/product/' + encodeURIComponent(code) + '.json?fields=' + FIELDS;
  let j: any = null;
  try { j = await getJson(url, 8000); } catch { j = await getJson(url, 12000); }
  if (!j || j.status !== 1 || !j.product) return null;
  const f = toFood(j.product);
  remember([f]);
  return f;
}

/* Zwei Wege zur Suche: die neue, schnelle Suchschnittstelle und die alte als Ersatz. */
const newSearch = (q: string) => 'https://search.openfoodfacts.org/search?q=' + encodeURIComponent(q) + '&langs=de&page_size=20&fields=' + FIELDS;
const oldSearch = (q: string) => 'https://world.openfoodfacts.org/cgi/search.pl?search_terms=' + encodeURIComponent(q) + '&search_simple=1&action=process&json=1&page_size=20&lc=de&fields=' + FIELDS;

/**
 * Sucht online. Probiert zuerst die schnelle Schnittstelle, dann die alte, und wiederholt einmal mit mehr Zeit.
 * Wirft erst, wenn alle Versuche scheitern. Abbrechbar, wenn weitergetippt wird.
 */
export async function offSearch(q: string, signal?: AbortSignal): Promise<OffFood[]> {
  const tries: [(q: string) => string, number, 'hits' | 'products'][] = [
    [newSearch, 6000, 'hits'],
    [oldSearch, 10000, 'products'],
    [newSearch, 12000, 'hits'],
  ];
  let last: unknown;
  for (const [url, ms, key] of tries) {
    if (signal?.aborted) throw new Error('abgebrochen');
    try {
      const j = await getJson(url(q), ms, signal);
      const list = ((j && j[key]) || []).map(toFood).filter((f: OffFood) => !f.missing);
      remember(list);
      return list;
    } catch (e) { last = e; }
  }
  throw last ?? new Error('offline');
}

/* Zwischenspeicher: Online gefundene Produkte merkt sich die App, damit sie später sofort und auch offline auftauchen. */
const CACHE_KEY = 'fitapp-offcache';
const CACHE_MAX = 400;
let cache: OffFood[] = [];
let cacheLoaded = false;
export async function loadOffCache() {
  if (cacheLoaded) return;
  cacheLoaded = true;
  try { const v = await AsyncStorage.getItem(CACHE_KEY); if (v) cache = JSON.parse(v); } catch {}
}
function remember(list: OffFood[]) {
  if (!list.length) return;
  const keyOf = (f: OffFood) => f.code || f.name;
  const fresh = new Set(list.map(keyOf));
  cache = [...list, ...cache.filter((f) => !fresh.has(keyOf(f)))].slice(0, CACHE_MAX);
  AsyncStorage.setItem(CACHE_KEY, JSON.stringify(cache)).catch(() => {});
}
/** Treffer aus dem Zwischenspeicher, ohne Internet. */
export const cachedOff = (match: (name: string) => boolean) => cache.filter((f) => match(f.name));
