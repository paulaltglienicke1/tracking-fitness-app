import { Platform } from 'react-native';
import { num } from './calc';
import { FoodBase } from './types';

/* Open Food Facts: freie Produktdatenbank (ODbL). https://world.openfoodfacts.org */
export type OffFood = FoodBase & { serving: number; missing: boolean; off: true };
const FIELDS = 'code,product_name,product_name_de,brands,nutriments,serving_quantity,serving_size,quantity,image_front_small_url';
const opts = (): RequestInit => (Platform.OS === 'web' ? {} : { headers: { 'User-Agent': 'FitnessApp/1.0 (privat, nicht kommerziell)' } });

function toFood(p: any): OffFood {
  const n = p.nutriments || {};
  let k = n['energy-kcal_100g'];
  if (k == null && n.energy_100g != null) k = n.energy_100g / 4.184;
  let name = String(p.product_name_de || p.product_name || '').trim() || 'Produkt ' + (p.code || '');
  const b = String(p.brands || '').split(',')[0].trim();
  if (b && !name.toLowerCase().includes(b.toLowerCase())) name = b + ' ' + name;
  // Getränke: Open Food Facts führt die Werte dann pro 100 ml
  const ml = /\d\s*(ml|cl|l)\b/i.test(String(p.serving_size || '') + ' ' + String(p.quantity || ''));
  const serving = num(p.serving_quantity);
  const portions = [];
  if (serving > 0) portions.push({ label: 'Portion', g: serving });
  if (ml && serving !== 250) portions.push({ label: 'Glas', g: 250 });
  const img = typeof p.image_front_small_url === 'string' && p.image_front_small_url.startsWith('https://') ? p.image_front_small_url : undefined;
  return { name, unit: 'g', ml: ml || undefined, portions, img, k: Math.round(num(k)), p: num(n.proteins_100g), c: num(n.carbohydrates_100g), f: num(n.fat_100g), serving, missing: k == null, off: true };
}
/** null = nicht in der Datenbank. Wirft bei Netzwerkfehler. */
export async function offByBarcode(code: string): Promise<OffFood | null> {
  const r = await fetch('https://world.openfoodfacts.org/api/v2/product/' + encodeURIComponent(code) + '.json?fields=' + FIELDS, opts());
  const j = await r.json().catch(() => null);
  if (!j || j.status !== 1 || !j.product) return null;
  return toFood(j.product);
}
export async function offSearch(q: string): Promise<OffFood[]> {
  const r = await fetch('https://world.openfoodfacts.org/cgi/search.pl?search_terms=' + encodeURIComponent(q) + '&search_simple=1&action=process&json=1&page_size=20&lc=de&fields=' + FIELDS, opts());
  const j = await r.json();
  return ((j && j.products) || []).map(toFood).filter((f: OffFood) => !f.missing);
}
