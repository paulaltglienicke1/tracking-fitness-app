import { useColorScheme } from 'react-native';

const light = {
  bg: '#eef1f5', surface: '#ffffff', sunk: '#f4f6f9', ink: '#131a2a', muted: '#5a6578', line: '#dbe1ea',
  accent: '#e04e26', accentInk: '#ffffff', accentSoft: '#fde9e2',
  prot: '#2c69d8', carb: '#c98a00', fat: '#a83d92', good: '#1b8f58', warn: '#c2301c',
};
const dark: Theme = {
  bg: '#0e131d', surface: '#182031', sunk: '#111827', ink: '#eef1f6', muted: '#9aa5b8', line: '#2a3548',
  accent: '#ff6d45', accentInk: '#1c0d07', accentSoft: '#3a2019',
  prot: '#6ea0ff', carb: '#f0b93a', fat: '#e07fcb', good: '#4cc48a', warn: '#ff7a66',
};
export type Theme = typeof light;
export function useT(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}
