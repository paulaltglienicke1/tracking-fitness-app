import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { iso, parseIso, shiftDay } from './calc';
import { day, load, saveDay } from './store';

/*
 * Schritte aus Health Connect (Android). Samsung Health schreibt seine Schritte dorthin,
 * wenn in Samsung Health unter Einstellungen > Health Connect die Freigabe an ist.
 * Die App liest nur Schritte, nichts anderes.
 */
const KEY = 'fitapp-health';
export const healthSupported = Platform.OS === 'android';

// Erst bei Bedarf laden, damit Web und iOS das Modul nie anfassen
const hc = () => require('react-native-health-connect') as typeof import('react-native-health-connect');

export async function healthConnected(): Promise<boolean> {
  if (!healthSupported) return false;
  try { return (await AsyncStorage.getItem(KEY)) === 'on'; } catch { return false; }
}

/** Fragt einmal die Berechtigung an. Gibt einen Hinweistext zurück, wenn es nicht klappt. */
export async function connectHealth(): Promise<string> {
  if (!healthSupported) return 'Nur in der Android-App möglich.';
  const H = hc();
  const st = await H.getSdkStatus();
  if (st === H.SdkAvailabilityStatus.SDK_UNAVAILABLE) return 'Health Connect ist auf diesem Handy nicht verfügbar.';
  if (st === H.SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) return 'Health Connect muss erst im Play Store aktualisiert werden.';
  if (!(await H.initialize())) return 'Health Connect ließ sich nicht starten.';
  const granted = await H.requestPermission([{ accessType: 'read', recordType: 'Steps' }]);
  if (!granted.some((g: any) => g.recordType === 'Steps')) return 'Ohne Freigabe für Schritte kann die App nichts lesen.';
  await AsyncStorage.setItem(KEY, 'on');
  await syncSteps();
  return '';
}

export async function disconnectHealth() { await AsyncStorage.removeItem(KEY).catch(() => {}); }

/** Schritte eines Tages aus Health Connect (Samsung Health zählt dort mit). */
async function stepsOn(date: string): Promise<number | null> {
  const H = hc();
  const start = parseIso(date), end = new Date(start); end.setDate(end.getDate() + 1);
  const now = new Date();
  const r: any = await H.aggregateRecord({
    recordType: 'Steps',
    timeRangeFilter: { operator: 'between', startTime: start.toISOString(), endTime: (end > now ? now : end).toISOString() },
  });
  return typeof r?.COUNT_TOTAL === 'number' ? r.COUNT_TOTAL : null;
}

/**
 * Übernimmt die Schritte von heute und den letzten 6 Tagen. Läuft beim Öffnen der App.
 * Ein höherer Wert von Hand bleibt stehen, damit nichts verloren geht.
 */
export async function syncSteps(days = 7): Promise<number> {
  if (!(await healthConnected())) return 0;
  const H = hc();
  try { if (!(await H.initialize())) return 0; } catch { return 0; }
  const today = iso(new Date());
  let changed = 0;
  for (let i = 0; i < days; i++) {
    const date = shiftDay(today, -i);
    try {
      const n = await stepsOn(date);
      if (n == null) continue;
      await load('day-' + date);
      const d = day(date);
      if (n > d.steps) { d.steps = Math.round(n); saveDay(date); changed++; }
    } catch {}
  }
  return changed;
}
