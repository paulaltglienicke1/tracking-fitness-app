/**
 * Farben der App. Design „hell und frisch“ in dunkel (Paul, 2026-11-23): fast schwarzer Grund,
 * Koralle als Akzent, Eiweiß koralle-hell, Kohlenhydrate bernstein, Fett türkis.
 * Die App ist immer dunkel, unabhängig von der Handy-Einstellung. Das helle Schema bleibt für später erhalten.
 */
const dark = {
  bg: '#111113', surface: '#1C1C1F', sunk: '#16161A', ink: '#F2F0EA', muted: '#9E9C95', line: '#2A2A2F',
  accent: '#E0592F', accentInk: '#FFFFFF', accentSoft: '#3A1F16',
  prot: '#F0997B', carb: '#EFAE4A', fat: '#5DCAA5', good: '#7CC26A', warn: '#F08080',
};
export type Theme = typeof dark;
export const light: Theme = {
  bg: '#F4F3EF', surface: '#FFFFFF', sunk: '#F1EFE8', ink: '#2C2C2A', muted: '#6B6A65', line: '#E2E0D8',
  accent: '#D85A30', accentInk: '#FFFFFF', accentSoft: '#FAECE7',
  prot: '#D85A30', carb: '#BA7517', fat: '#1D9E75', good: '#3B6D11', warn: '#A32D2D',
};
export function useT(): Theme {
  return dark;
}
