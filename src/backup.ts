import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { deleteAsync, readAsStringAsync, StorageAccessFramework as SAF, writeAsStringAsync } from 'expo-file-system/legacy';
import { iso } from './calc';
import { exportAll, importAll } from './store';

/*
 * Automatische Sicherung (nur Android-App): Einmal einen Ordner wählen, z. B. „Download/Fitness-Sicherung“.
 * Danach legt die App beim Öffnen höchstens einmal pro Tag eine Sicherung dort ab und behält die letzten 14.
 * Der Ordner liegt außerhalb der App, die Sicherungen überleben also auch das Löschen der App oder eines Browsers.
 */
const KEY = 'fitapp-backup';
const PREFIX = 'fitness-sicherung-';
const KEEP = 14;
type State = { dir?: string; last?: string };

export const backupSupported = Platform.OS === 'android';

async function state(): Promise<State> {
  try { const v = await AsyncStorage.getItem(KEY); return v ? JSON.parse(v) : {}; } catch { return {}; }
}
async function setState(s: State) { await AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {}); }
export const backupInfo = state;

const nameOf = (uri: string) => decodeURIComponent(uri).split('/').pop() || '';
async function ownFiles(dir: string) {
  const all = await SAF.readDirectoryAsync(dir);
  return all.filter((u) => nameOf(u).startsWith(PREFIX)).sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
}

/** Lässt den Nutzer einen Ordner wählen. Die Berechtigung bleibt auch nach Neustarts erhalten. */
export async function chooseBackupFolder(): Promise<boolean> {
  if (!backupSupported) return false;
  const r = await SAF.requestDirectoryPermissionsAsync();
  if (!r.granted) return false;
  await setState({ dir: r.directoryUri });
  await backupNow();
  return true;
}

/** Schreibt sofort eine Sicherung. Gibt den Dateinamen zurück oder wirft bei Fehlern. */
export async function backupNow(): Promise<string> {
  const s = await state();
  if (!s.dir) throw new Error('kein Ordner');
  const today = iso(new Date());
  const name = PREFIX + today;
  const files = await ownFiles(s.dir);
  // Sicherung von heute ersetzen statt eine zweite anzulegen
  for (const u of files.filter((u) => nameOf(u).startsWith(name))) await deleteAsync(u, { idempotent: true });
  const uri = await SAF.createFileAsync(s.dir, name, 'application/json');
  await writeAsStringAsync(uri, await exportAll());
  // Nur die neuesten Sicherungen behalten
  const rest = (await ownFiles(s.dir));
  for (const u of rest.slice(0, Math.max(0, rest.length - KEEP))) await deleteAsync(u, { idempotent: true });
  await setState({ ...s, last: today });
  return name + '.json';
}

/** Beim App-Start aufrufen: sichert, wenn heute noch keine Sicherung gemacht wurde. Fehler werden still ignoriert. */
export async function autoBackup() {
  if (!backupSupported) return;
  const s = await state();
  if (!s.dir || s.last === iso(new Date())) return;
  try { await backupNow(); } catch {}
}

/** Spielt die neueste Sicherung aus dem gewählten Ordner ein. Gibt die Zahl der Einträge zurück. */
export async function restoreLatest(): Promise<{ n: number; file: string }> {
  const s = await state();
  if (!s.dir) throw new Error('kein Ordner');
  const files = await ownFiles(s.dir);
  if (!files.length) throw new Error('keine Sicherung');
  const latest = files[files.length - 1];
  const n = await importAll(await readAsStringAsync(latest));
  return { n, file: nameOf(latest) };
}
