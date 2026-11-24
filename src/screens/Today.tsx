import React, { useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { Pedometer } from 'expo-sensors';
import Svg, { Circle } from 'react-native-svg';
import { connectHealth, disconnectHealth, healthConnected, healthSupported, syncSteps } from '../health';
import { dayBurn, dayLabel, iso, n1, num, parseIso, r0, sum, targets, thousands } from '../calc';
import { SLOTS } from '../data';
import { day, lists, profile, saveDay } from '../store';
import { useT } from '../theme';
import { Bar, Btn, Card, ErrText, Field, H2, Item, Pill, Row, Sheet, Txt } from '../ui';

export type TabId = 'heute' | 'essen' | 'training' | 'listen' | 'profil';

export function Today({ cur, go }: { cur: string; go: (tab: TabId, slot?: string) => void }) {
  const t = useT();
  const p = profile(), d = day(cur), tg = targets(p, d.steps, dayBurn(d)), e = sum(d.meals);
  const left = r0(tg.kcal) - r0(e.k), over = left < 0;
  const [stepsOpen, setStepsOpen] = useState(false);
  const R = 52, C = 2 * Math.PI * R, frac = tg.kcal > 0 ? Math.min(1, e.k / tg.kcal) : 0;
  let vol = 0, nsets = 0;
  d.workout.forEach((x) => x.sets.forEach((s) => { if (s.r) { nsets++; vol += s.w * s.r; } }));
  const open = lists().shop.filter((i) => !i.done).length;
  const eq: [string, number][] = tg.measured
    ? [['Verbrauch (gemessen)', p.tdee || 0], [tg.adj >= 0 ? '+ Überschuss' : '− Defizit', Math.abs(tg.adj)], ['Tagesziel', tg.kcal], ['− Gegessen', e.k]]
    : [['Grundziel', tg.goalBase], ['+ Schritte', tg.sk], ...(tg.tk > 0 || d.done ? [['+ Training', tg.tk] as [string, number]] : []), ['Tagesziel', tg.kcal], ['− Gegessen', e.k]];
  const macros: [string, number, number, string][] = [['Eiweiß', e.p, tg.p, t.prot], ['Kohlenhydrate', e.c, tg.c, t.carb], ['Fett', e.f, tg.f, t.fat]];

  return (
    <>
      {!p.set && (
        <View style={{ backgroundColor: t.accentSoft, borderColor: t.accent, borderWidth: 1, borderRadius: 14, padding: 12, gap: 8 }}>
          <Txt><Txt bold>Die Zahlen unten sind Beispielwerte.</Txt> Trag Alter, Gewicht, Größe und Ziel ein, dann rechnet die App mit deinen Daten.</Txt>
          <Btn kind="pri" title="Profil ausfüllen" onPress={() => go('profil')} />
        </View>
      )}
      <Card>
        <Row style={{ gap: 14 }}>
          <View style={{ width: 132, height: 132, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={132} height={132} viewBox="0 0 120 120" style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
              <Circle cx={60} cy={60} r={R} fill="none" stroke={t.line} strokeWidth={10} />
              <Circle cx={60} cy={60} r={R} fill="none" stroke={over ? (p.goal === 'gain' ? t.good : t.warn) : t.accent} strokeWidth={10} strokeLinecap="round" strokeDasharray={`${C * frac} ${C}`} />
            </Svg>
            <Text style={{ color: t.ink, fontSize: 38, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{Math.abs(left)}</Text>
            <Txt small muted>kcal {over ? 'drüber' : 'übrig'}</Txt>
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            {eq.map(([l, v]) => (
              <Row key={l} between><Txt>{l}</Txt><Txt bold style={{ fontVariant: ['tabular-nums'] }}>{r0(v)}</Txt></Row>
            ))}
          </View>
        </Row>
        <Row style={{ gap: 12, alignItems: 'flex-start' }}>
          {macros.map(([l, v, max, col]) => (
            <View key={l} style={{ flex: 1, gap: 5 }}>
              <Txt small muted numberOfLines={1}>{l}</Txt>
              <Bar value={v} max={max} color={col} />
              <Txt small><Txt small bold>{n1(v)}</Txt> / {r0(max)} g</Txt>
            </View>
          ))}
        </Row>
      </Card>

      <Card>
        <Row between>
          <View style={{ flex: 1 }}>
            <H2>Schritte</H2>
            <Txt><Txt bold>{thousands(d.steps)}</Txt> <Txt muted>≈ {r0(tg.sk)} kcal verbrannt</Txt></Txt>
          </View>
          <Btn title="Eintragen" onPress={() => setStepsOpen(true)} />
        </Row>
      </Card>

      <Card>
        <Row between>
          <View style={{ flex: 1 }}>
            <H2>Training</H2>
            {d.done && <Txt bold color={t.good}>✓ Abgeschlossen · ≈ {r0(d.wkcal || 0)} kcal verbrannt</Txt>}
            {d.workout.length ? <Txt><Txt bold>{d.workout.length}</Txt> {d.workout.length === 1 ? 'Übung' : 'Übungen'} · <Txt bold>{nsets}</Txt> {nsets === 1 ? 'Satz' : 'Sätze'} · <Txt bold>{thousands(vol)}</Txt> kg bewegt{d.done && d.wmin ? ' · ' + d.wmin + ' Min' : ''}</Txt> : (d.acts || []).length ? null : <Txt muted>Noch kein Training eingetragen</Txt>}
            {d.workout.length > 0 && !d.done && <Txt small muted>Noch nicht abgeschlossen</Txt>}
            {(d.acts || []).map((x) => <Txt key={x.id}><Txt bold color={t.good}>✓</Txt> {x.name}{x.min ? ' · ' + x.min + ' Min' : ''} · <Txt bold>{r0(x.kcal)}</Txt> kcal</Txt>)}
          </View>
          <Btn title="Öffnen" onPress={() => go('training')} />
        </Row>
      </Card>

      <Card>
        <Row between><H2>Mahlzeiten</H2><Btn small title="Öffnen" onPress={() => go('essen')} /></Row>
        <View>
          {SLOTS.map(([id, name], i) => {
            const l = d.meals.filter((m) => m.slot === id);
            return <Item key={id} first={i === 0} title={name} sub={l.length ? l.length + (l.length === 1 ? ' Eintrag' : ' Einträge') : 'Noch nichts eingetragen'} onPress={() => go('essen', id)}
              right={<Row><Txt bold>{r0(sum(l).k)} kcal</Txt><Pill text="+" /></Row>} />;
          })}
        </View>
      </Card>

      <Card>
        <Row between>
          <View style={{ flex: 1 }}>
            <H2>Einkaufsliste</H2>
            {open ? <Txt><Txt bold>{open}</Txt> offen</Txt> : <Txt muted>Nichts offen</Txt>}
          </View>
          <Btn title="Öffnen" onPress={() => go('listen')} />
        </Row>
      </Card>

      <Card>
        <Row between>
          <View style={{ flex: 1 }}>
            <H2>Fortschritt</H2>
            <Txt muted>Gewicht, Kalorien, Eiweiß und Kraftwerte im Verlauf</Txt>
          </View>
          <Btn title="Öffnen" onPress={() => go('profil')} />
        </Row>
      </Card>

      {stepsOpen && <StepsSheet cur={cur} onClose={() => setStepsOpen(false)} />}
    </>
  );
}

function StepsSheet({ cur, onClose }: { cur: string; onClose: () => void }) {
  const d = day(cur);
  const [v, setV] = useState(d.steps ? String(d.steps) : '');
  const [msg, setMsg] = useState('');
  const add = (n: number) => setV(String(r0(num(v)) + n));
  async function fromPhone() {
    setMsg('');
    try {
      if (!(await Pedometer.isAvailableAsync())) { setMsg('Dieses Gerät hat keinen Schrittzähler.'); return; }
      const perm = await Pedometer.requestPermissionsAsync();
      if (!perm.granted) { setMsg('Ohne Zugriff auf „Bewegung & Fitness“ kann die App keine Schritte lesen. Du kannst ihn in den iPhone-Einstellungen erlauben.'); return; }
      const start = parseIso(cur), end = new Date(start); end.setHours(23, 59, 59, 999);
      const now = new Date();
      const res = await Pedometer.getStepCountAsync(start, end > now ? now : end);
      setV(String(res.steps));
    } catch {
      setMsg('Schritte konnten nicht gelesen werden. Das iPhone speichert nur die letzten sieben Tage.');
    }
  }
  return (
    <Sheet visible onClose={onClose} title={'Schritte für ' + dayLabel(cur)}>
      <Field label="Anzahl aus deiner Schritte-App oder Uhr" keyboardType="number-pad" value={v} onChangeText={setV} placeholder="z. B. 8500" />
      <Row>
        <Btn small title="+1.000" onPress={() => add(1000)} />
        <Btn small title="+5.000" onPress={() => add(5000)} />
        {Platform.OS === 'ios' && cur <= iso(new Date()) && <Btn small title="Vom iPhone übernehmen" onPress={fromPhone} />}
      </Row>
      {healthSupported && <HealthBox cur={cur} onSteps={(n) => setV(String(n))} />}
      <ErrText text={msg} />
      <Row>
        <Btn flex kind="ghost" title="Abbrechen" onPress={onClose} />
        <Btn flex kind="pri" title="Speichern" onPress={() => { d.steps = Math.max(0, r0(num(v))); saveDay(cur); onClose(); }} />
      </Row>
    </Sheet>
  );
}

/** Verbindung zu Samsung Health über Health Connect (nur Android). */
function HealthBox({ cur, onSteps }: { cur: string; onSteps: (n: number) => void }) {
  const [on, setOn] = useState<boolean | null>(null);
  const [msg, setMsg] = useState('');
  useEffect(() => { healthConnected().then(setOn); }, []);
  if (on === null) return null;
  const refresh = async () => { await syncSteps(); onSteps(day(cur).steps); };
  return on ? (
    <View style={{ gap: 6 }}>
      <Txt small muted>Schritte kommen automatisch aus Samsung Health (über Health Connect), beim Öffnen der App für die letzten 7 Tage.</Txt>
      <Row>
        <Btn small title="Jetzt abgleichen" onPress={refresh} />
        <Btn small kind="ghost" title="Trennen" onPress={async () => { await disconnectHealth(); setOn(false); }} />
      </Row>
    </View>
  ) : (
    <View style={{ gap: 6 }}>
      <Btn small kind="pri" title="Mit Samsung Health verbinden" onPress={async () => {
        setMsg('');
        try { const err = await connectHealth(); if (err) setMsg(err); else { setOn(true); onSteps(day(cur).steps); } }
        catch { setMsg('Verbindung hat nicht geklappt. Ist Health Connect installiert?'); }
      }} />
      <Txt small muted>Vorher in Samsung Health unter Einstellungen bei „Health Connect“ das Teilen der Schritte erlauben.</Txt>
      <ErrText text={msg} />
    </View>
  );
}
