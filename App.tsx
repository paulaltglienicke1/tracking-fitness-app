import React, { useEffect, useState } from 'react';
import { AppState, Pressable, ScrollView, Text, View } from 'react-native';
import { autoBackup, backupInfo, backupNow, backupSupported } from './src/backup';
import { refreshExpenditure } from './src/expenditure';
import { syncSteps } from './src/health';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { dayBurn, dayLabel, iso, parseIso, shiftDay, sum, targets } from './src/calc';
import { Food } from './src/screens/Food';
import { Lists } from './src/screens/Lists';
import { Profile } from './src/screens/Profile';
import { TabId, Today } from './src/screens/Today';
import { Training } from './src/screens/Training';
import { BASE, day, load, loadMany, profile, ready, useStore } from './src/store';
import { useT } from './src/theme';
import { Txt } from './src/ui';

const TABS: [TabId, string][] = [['heute', 'Heute'], ['essen', 'Essen'], ['training', 'Training'], ['listen', 'Listen'], ['profil', 'Profil']];
const ICON: Record<TabId, string> = {
  heute: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  essen: 'M6 3v8M3 3v5a3 3 0 0 0 6 0V3M6 11v10M17 3c-2 2-3 5-3 8h3zM17 11v10',
  training: 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12',
  listen: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  profil: 'M4 21c0-4 4-6 8-6s8 2 8 6',
};

const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

/**
 * Kalorienziel des Tages erreicht? Abnehmen: höchstens das Tagesziel. Zunehmen: mindestens das Tagesziel.
 * Halten: höchstens 10 % daneben. Je 3 % Spielraum. Tage ohne Einträge und künftige Tage bleiben neutral.
 */
function dayStatus(d: string, today: string): 'good' | 'bad' | null {
  if (d > today || !ready('day-' + d)) return null;
  const x = day(d);
  if (!x.meals.length) return null;
  const p = profile(), goal = targets(p, x.steps, dayBurn(x)).kcal, e = sum(x.meals).k;
  const over = e > goal * (p.goal === 'hold' ? 1.1 : 1.03), under = e < goal * (p.goal === 'hold' ? 0.9 : 0.97);
  if (p.goal === 'lose') return over ? 'bad' : d === today ? null : 'good';
  if (p.goal === 'gain') return !under ? 'good' : d === today ? null : 'bad';
  return over ? 'bad' : under ? (d === today ? null : 'bad') : 'good';
}

function Main() {
  useStore();
  const t = useT();
  const ins = useSafeAreaInsets();
  const [tab, setTab] = useState<TabId>('heute');
  const [cur, setCur] = useState(iso(new Date()));
  const [openSlot, setOpenSlot] = useState<string | undefined>();
  useEffect(() => { Promise.all(BASE.map((k) => load(k))).then(() => refreshExpenditure()).catch(() => {}); }, []);
  // Automatische Sicherung: beim Start einmal am Tag, und jedes Mal, wenn die App in den Hintergrund geht
  useEffect(() => {
    if (!backupSupported) return;
    autoBackup();
    syncSteps().catch(() => {});
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') syncSteps().catch(() => {});
      if (st === 'background') setTimeout(() => { backupInfo().then((s) => { if (s.dir) backupNow().catch(() => {}); }); }, 400);
    });
    return () => sub.remove();
  }, []);
  useEffect(() => { load('day-' + cur); }, [cur]);
  const today = iso(new Date());
  const monday = shiftDay(cur, -((parseIso(cur).getDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => shiftDay(monday, i));
  useEffect(() => { loadMany(week.map((d) => 'day-' + d)); }, [monday]);
  const isReady = BASE.every(ready) && ready('day-' + cur);
  const dated = tab === 'heute' || tab === 'essen' || tab === 'training';
  const go = (to: TabId, slot?: string) => { setOpenSlot(slot); setTab(to); };
  const navBtn = { minWidth: 38, height: 38, borderRadius: 10, borderWidth: 1, borderColor: t.line, backgroundColor: t.surface, alignItems: 'center' as const, justifyContent: 'center' as const, paddingHorizontal: 8 };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar style="light" />
      <View style={{ flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
        <View style={{ paddingTop: ins.top + 10, paddingHorizontal: 16, paddingBottom: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text accessibilityRole="header" style={{ color: t.ink, fontSize: 24, fontWeight: '700' }}>{tab === 'heute' ? dayLabel(cur) : TABS.find((x) => x[0] === tab)?.[1]}</Text>
          {dated && cur !== today && (
            <Pressable accessibilityRole="button" accessibilityLabel="Zu heute springen" style={navBtn} onPress={() => setCur(today)}><Text style={{ color: t.ink, fontWeight: '700' }}>Zu heute</Text></Pressable>
          )}
        </View>
        {dated && (
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 8, paddingBottom: 8 }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Vorherige Woche" hitSlop={6} style={{ width: 26, height: 40, alignItems: 'center', justifyContent: 'center' }} onPress={() => setCur(shiftDay(cur, -7))}><Text style={{ color: t.muted, fontSize: 24 }}>‹</Text></Pressable>
            {week.map((d) => {
              const st = dayStatus(d, today), on = d === cur, future = d > today;
              const bg = st === 'good' ? t.good : st === 'bad' ? t.warn : t.surface;
              return (
                <Pressable key={d} accessibilityRole="button" accessibilityState={{ selected: on }}
                  accessibilityLabel={dayLabel(d) + (st === 'good' ? ', Ziel erreicht' : st === 'bad' ? ', Ziel verfehlt' : '')}
                  onPress={() => setCur(d)} style={{ flex: 1, alignItems: 'center', gap: 3 }}>
                  <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: bg, borderWidth: on ? 3 : 1, borderColor: on ? t.ink : st ? bg : t.line, opacity: future ? 0.55 : 1 }}>
                    <Text style={{ color: st ? t.bg : t.ink, fontWeight: d === today || on ? '900' : '600', fontSize: 15, fontVariant: ['tabular-nums'] }}>{parseIso(d).getDate()}</Text>
                  </View>
                  <Text style={{ color: on ? t.ink : t.muted, fontSize: 12, fontWeight: on ? '800' : '500' }}>{WD[parseIso(d).getDay()]}{st === 'good' ? ' ✓' : st === 'bad' ? ' ✕' : ''}</Text>
                </Pressable>
              );
            })}
            <Pressable accessibilityRole="button" accessibilityLabel="Nächste Woche" hitSlop={6} style={{ width: 26, height: 40, alignItems: 'center', justifyContent: 'center' }} onPress={() => setCur(shiftDay(cur, 7))}><Text style={{ color: t.muted, fontSize: 24 }}>›</Text></Pressable>
          </View>
        )}
        <ScrollView key={tab} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ padding: 16, paddingTop: 8, gap: 12 }}>
          {!isReady ? <Txt muted>Lade deine Einträge …</Txt>
            : tab === 'heute' ? <Today cur={cur} go={go} />
            : tab === 'essen' ? <Food cur={cur} openSlot={openSlot} clearOpenSlot={() => setOpenSlot(undefined)} />
            : tab === 'training' ? <Training cur={cur} />
            : tab === 'listen' ? <Lists />
            : <Profile />}
        </ScrollView>
        <View style={{ flexDirection: 'row', backgroundColor: t.surface, borderTopWidth: 1, borderTopColor: t.line, paddingBottom: ins.bottom }}>
          {TABS.map(([id, label]) => {
            const on = id === tab, col = on ? t.accent : t.muted;
            return (
              <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => go(id)} style={{ flex: 1, alignItems: 'center', paddingTop: 8, paddingBottom: 8, gap: 2 }}>
                <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={col} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  {id === 'profil' && <Circle cx={12} cy={8} r={4} />}
                  <Path d={ICON[id]} />
                </Svg>
                <Text style={{ color: col, fontSize: 12, fontWeight: '700' }}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

export default function App() {
  return <SafeAreaProvider><Main /></SafeAreaProvider>;
}
