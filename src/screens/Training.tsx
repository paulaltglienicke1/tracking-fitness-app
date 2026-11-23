import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { dayLabel, iso, METS, n1, num, r0, shortDate, thousands, trainKcal, uid } from '../calc';
import { EXS, GROUPS } from '../data';
import { day, profile, save, saveDay, train } from '../store';
import { useT } from '../theme';
import { Activity, Plan, SetRow, WEx } from '../types';
import { Btn, Card, Choice, ErrText, Field, H2, Input, Item, Pill, Row, Seg, Sheet, Txt } from '../ui';

type Mode = null | { t: 'ex'; target: 'day' | 'plan' } | { t: 'start' } | { t: 'plan' } | { t: 'finish' } | { t: 'act'; id?: string };

const setsText = (sets: SetRow[]) => sets.map((s) => n1(s.w) + ' kg × ' + s.r).join(', ');

function prevFor(name: string, cur: string) {
  const l = train().last[name];
  if (!l) return null;
  if (l.d < cur) return { d: l.d, sets: l.sets };
  if (l.d === cur && l.pd && l.ps) return { d: l.pd, sets: l.ps };
  return null;
}
function touchLast(ex: WEx, cur: string) {
  const tr = train(), sets = ex.sets.filter((s) => s.r).map((s) => ({ w: s.w, r: s.r })), l = tr.last[ex.name];
  if (!l) tr.last[ex.name] = { d: cur, sets };
  else if (l.d === cur) l.sets = sets;
  else if (cur > l.d) tr.last[ex.name] = { d: cur, sets, pd: l.d, ps: l.sets };
  else return;
  save('train');
}
function addExToDay(cur: string, name: string, nSets = 1, reps = 0) {
  const pv = prevFor(name, cur), sets: SetRow[] = [];
  for (let i = 0; i < nSets; i++) {
    const ps = pv && pv.sets.length ? pv.sets[Math.min(i, pv.sets.length - 1)] : null;
    sets.push({ w: ps ? ps.w : 0, r: reps || (ps ? ps.r : 0) });
  }
  const ex = { name, sets };
  const dd = day(cur);
  if (!dd.workout.length && cur === iso(new Date())) dd.wstart = Date.now(); // Startzeit für die Dauer-Schätzung
  dd.workout.push(ex);
  touchLast(ex, cur);
}

export function Training({ cur }: { cur: string }) {
  const t = useT();
  const [sub, setSub] = useState<'tag' | 'plans'>('tag');
  const [mode, setMode] = useState<Mode>(null);
  const [draft, setDraft] = useState<(Plan & { isNew?: boolean }) | null>(null);
  const [err, setErr] = useState('');
  const tr = train(), d = day(cur);
  const close = () => { setMode(null); setDraft(null); setErr(''); };

  function pickExercise(name: string) {
    if (mode?.t === 'ex' && mode.target === 'plan' && draft) {
      setDraft({ ...draft, ex: [...draft.ex, { name, sets: 3, reps: 10 }] });
      setMode({ t: 'plan' });
    } else { addExToDay(cur, name); saveDay(cur); close(); }
  }
  function usePlan(pl: Plan) {
    pl.ex.forEach((x) => addExToDay(cur, x.name, x.sets, x.reps));
    saveDay(cur); setSub('tag'); close();
  }
  function savePlan() {
    if (!draft) return;
    if (!draft.name.trim()) { setErr('Gib dem Plan einen Namen.'); return; }
    if (!draft.ex.length) { setErr('Füge mindestens eine Übung hinzu.'); return; }
    const o: Plan = { id: draft.id, name: draft.name.trim(), ex: draft.ex };
    const i = tr.plans.findIndex((x) => x.id === o.id);
    if (i >= 0) tr.plans[i] = o; else tr.plans.push(o);
    save('train'); close();
  }
  const cell = { textAlign: 'center' as const, paddingHorizontal: 4 };
  let nsets = 0, vol = 0;
  d.workout.forEach((x) => x.sets.forEach((st) => { if (st.r) { nsets++; vol += st.w * st.r; } }));

  return (
    <>
      <Seg value={sub} onChange={setSub} options={[['tag', 'Training'], ['plans', 'Pläne']]} />
      {sub === 'plans' ? (
        <>
          <Btn kind="pri" title="Neuen Plan anlegen" onPress={() => { setDraft({ id: uid(), name: '', ex: [], isNew: true }); setMode({ t: 'plan' }); }} />
          {!tr.plans.length && <Card><Txt muted>Ein Plan ist eine feste Reihenfolge von Übungen, zum Beispiel Push, Pull oder Beine. Du startest ihn später mit einem Tipp.</Txt></Card>}
          {tr.plans.map((pl) => (
            <Card key={pl.id}>
              <Row between><View style={{ flex: 1 }}><H2>{pl.name}</H2></View><Btn small title="Bearbeiten" onPress={() => { setDraft(JSON.parse(JSON.stringify(pl))); setMode({ t: 'plan' }); }} /></Row>
              <Txt small muted>{pl.ex.map((x) => x.name + ' ' + x.sets + '×' + x.reps).join(' · ')}</Txt>
              <Btn small kind="pri" title={'Für ' + dayLabel(cur) + ' starten'} onPress={() => usePlan(pl)} />
            </Card>
          ))}
        </>
      ) : (
        <>
          <Row>
            <Btn flex kind="pri" title="Übung hinzufügen" onPress={() => setMode({ t: 'ex', target: 'day' })} />
            <Btn flex title="Plan starten" onPress={() => setMode({ t: 'start' })} />
          </Row>
          {d.done && (
            <View style={{ backgroundColor: t.good, borderRadius: 16, padding: 14, gap: 6 }}>
              <Text accessibilityRole="header" style={{ color: t.surface, fontSize: 20, fontWeight: '700' }}>✓ Training abgeschlossen</Text>
              <Text style={{ color: t.surface, fontSize: 16, fontWeight: '600' }}>{d.wmin || 0} Min · ≈ {r0(d.wkcal || 0)} kcal verbrannt</Text>
              <Text style={{ color: t.surface, fontSize: 14 }}>{d.workout.length} {d.workout.length === 1 ? 'Übung' : 'Übungen'} · {nsets} {nsets === 1 ? 'Satz' : 'Sätze'} · {thousands(vol)} kg bewegt</Text>
              <Row style={{ marginTop: 4 }}>
                <Btn small title="Dauer ändern" onPress={() => setMode({ t: 'finish' })} />
                <Btn small title="Wieder öffnen" onPress={() => { d.done = false; saveDay(cur); }} />
              </Row>
            </View>
          )}
          {!d.workout.length && <Card><Txt muted>Für {dayLabel(cur)} ist noch kein Training eingetragen. Füge eine Übung hinzu, dann trägst du pro Satz Gewicht und Wiederholungen ein.</Txt></Card>}
          {d.workout.map((x, i) => {
            const pv = prevFor(x.name, cur);
            return (
              <Card key={i + x.name + d.workout.length}>
                <Row between>
                  <View style={{ flex: 1 }}><H2>{x.name}</H2></View>
                  <Pressable accessibilityRole="button" accessibilityLabel="Übung entfernen" hitSlop={8} onPress={() => { d.workout.splice(i, 1); saveDay(cur); }}><Text style={{ color: t.muted, fontSize: 24 }}>×</Text></Pressable>
                </Row>
                {pv && pv.sets.length > 0 && <Txt small muted>Letztes Mal ({shortDate(pv.d)}): {setsText(pv.sets)}</Txt>}
                <Row><Txt small muted bold style={{ width: 34, textAlign: 'center' }}>Satz</Txt><Txt small muted bold style={{ flex: 1, textAlign: 'center' }}>Gewicht (kg)</Txt><Txt small muted bold style={{ flex: 1, textAlign: 'center' }}>Wdh.</Txt><View style={{ width: 34 }} /></Row>
                {x.sets.map((s, j) => (
                  <Row key={j + '-' + x.sets.length}>
                    <Txt bold style={{ width: 34, textAlign: 'center' }}>{j + 1}</Txt>
                    <Input style={[{ flex: 1 }, cell]} accessibilityLabel={'Gewicht Satz ' + (j + 1)} keyboardType="decimal-pad" selectTextOnFocus defaultValue={s.w ? String(s.w).replace('.', ',') : ''} placeholder="0"
                      onChangeText={(v) => { s.w = Math.max(0, num(v)); saveDay(cur); touchLast(x, cur); }} />
                    <Input style={[{ flex: 1 }, cell]} accessibilityLabel={'Wiederholungen Satz ' + (j + 1)} keyboardType="number-pad" selectTextOnFocus defaultValue={s.r ? String(s.r) : ''} placeholder="0"
                      onChangeText={(v) => { s.r = Math.max(0, r0(num(v))); saveDay(cur); touchLast(x, cur); }} />
                    <Pressable accessibilityRole="button" accessibilityLabel="Satz löschen" hitSlop={8} style={{ width: 34, alignItems: 'center' }} onPress={() => { x.sets.splice(j, 1); saveDay(cur); touchLast(x, cur); }}><Text style={{ color: t.muted, fontSize: 22 }}>×</Text></Pressable>
                  </Row>
                ))}
                <Btn small title="Satz hinzufügen" onPress={() => { const l = x.sets[x.sets.length - 1]; x.sets.push(l ? { w: l.w, r: l.r } : { w: 0, r: 0 }); saveDay(cur); touchLast(x, cur); }} />
              </Card>
            );
          })}
          {nsets > 0 && !d.done && <Btn kind="pri" title="Training abschließen" onPress={() => setMode({ t: 'finish' })} />}
          <Card>
            <H2>Weitere Aktivitäten</H2>
            {(d.acts || []).length > 0
              ? <View>{(d.acts || []).map((x, i) => <Item key={x.id} first={i === 0} title={x.name} sub={x.min ? x.min + ' Min' : undefined} right={<Txt bold>{r0(x.kcal)} kcal</Txt>} onPress={() => setMode({ t: 'act', id: x.id })} />)}</View>
              : <Txt muted>Für alles ohne Sätze und Gewichte, zum Beispiel Kickboxen, Joggen, Fußball oder ein Umzug. Den Verbrauch schätzt du selbst.</Txt>}
            <Btn title="Aktivität manuell eintragen" onPress={() => setMode({ t: 'act' })} />
          </Card>
        </>
      )}

      <Sheet visible={!!mode} onClose={close} title={!mode ? '' : mode.t === 'act' ? (mode.id ? 'Aktivität bearbeiten' : 'Aktivität eintragen') : mode.t === 'finish' ? 'Training abschließen' : mode.t === 'ex' ? 'Übung wählen' : mode.t === 'start' ? 'Plan starten' : draft?.isNew ? 'Neuer Plan' : 'Plan bearbeiten'}>
        {mode?.t === 'act' && <ActForm cur={cur} id={mode.id} close={close} />}
        {mode?.t === 'finish' && <Finish cur={cur} nsets={nsets} vol={vol} close={close} />}
        {mode?.t === 'ex' && <ExPicker onPick={pickExercise} onCancel={() => (mode.target === 'plan' ? setMode({ t: 'plan' }) : close())} />}
        {mode?.t === 'start' && (
          <>
            {tr.plans.length ? <View>{tr.plans.map((pl, i) => <Item key={pl.id} first={i === 0} title={pl.name} sub={pl.ex.length + ' Übungen'} right={<Pill text="Start" />} onPress={() => usePlan(pl)} />)}</View>
              : <Txt muted>Du hast noch keinen Plan. Leg einen unter „Pläne“ an.</Txt>}
            <Btn kind="ghost" title="Schließen" onPress={close} />
          </>
        )}
        {mode?.t === 'plan' && draft && (
          <>
            <Field label="Name" value={draft.name} onChangeText={(v) => setDraft({ ...draft, name: v })} placeholder="z. B. Push, Pull, Beine" autoCorrect={false} />
            {draft.ex.length ? draft.ex.map((x, i) => (
              <Row key={i + x.name + draft.ex.length}>
                <Txt style={{ flex: 1 }}>{x.name}</Txt>
                <Input style={[{ width: 56 }, cell]} accessibilityLabel="Sätze" keyboardType="number-pad" selectTextOnFocus defaultValue={String(x.sets)} onChangeText={(v) => { x.sets = Math.min(20, Math.max(1, r0(num(v)) || 1)); }} />
                <Txt muted>×</Txt>
                <Input style={[{ width: 56 }, cell]} accessibilityLabel="Wiederholungen" keyboardType="number-pad" selectTextOnFocus defaultValue={String(x.reps)} onChangeText={(v) => { x.reps = Math.max(1, r0(num(v)) || 1); }} />
                <Pressable accessibilityRole="button" accessibilityLabel="Übung entfernen" hitSlop={8} onPress={() => setDraft({ ...draft, ex: draft.ex.filter((_, k) => k !== i) })}><Text style={{ color: t.muted, fontSize: 22 }}>×</Text></Pressable>
              </Row>
            )) : <Txt muted>Noch keine Übungen im Plan.</Txt>}
            {draft.ex.length > 0 && <Txt small muted>Sätze × Wiederholungen</Txt>}
            <Btn title="Übung hinzufügen" onPress={() => setMode({ t: 'ex', target: 'plan' })} />
            <ErrText text={err} />
            <Row>
              {!draft.isNew && <Btn kind="danger" title="Löschen" onPress={() => { tr.plans = tr.plans.filter((x) => x.id !== draft.id); save('train'); close(); }} />}
              <Btn flex kind="ghost" title="Abbrechen" onPress={close} />
              <Btn flex kind="pri" title="Speichern" onPress={savePlan} />
            </Row>
          </>
        )}
      </Sheet>
    </>
  );
}

function ExPicker({ onPick, onCancel }: { onPick: (name: string) => void; onCancel: () => void }) {
  const [q, setQ] = useState('');
  const [name, setName] = useState('');
  const [group, setGroup] = useState('Sonstiges');
  const [err, setErr] = useState('');
  const tr = train(), ql = q.trim().toLowerCase();
  const all = tr.custom.concat(EXS).filter((x) => x.name.toLowerCase().includes(ql) || x.group.toLowerCase().includes(ql));
  return (
    <>
      <Input accessibilityLabel="Übung suchen" value={q} onChangeText={setQ} placeholder="Suchen, z. B. Bank oder Beine" autoCorrect={false} />
      {all.length ? <View>{all.map((x, i) => <Item key={x.name} first={i === 0} title={x.name} right={<Txt small muted>{x.group}</Txt>} onPress={() => onPick(x.name)} />)}</View> : <Txt muted>Keine Übung gefunden. Leg sie unten selbst an.</Txt>}
      <Txt small muted bold>Eigene Übung anlegen</Txt>
      <Input accessibilityLabel="Name der Übung" value={name} onChangeText={setName} placeholder="Name" autoCorrect={false} />
      <Choice label="Muskelgruppe" value={group} onChange={setGroup} options={GROUPS.map((g) => [g, g] as [string, string])} />
      <ErrText text={err} />
      <Btn title="Anlegen und hinzufügen" onPress={() => {
        const nm = name.trim();
        if (!nm) { setErr('Gib der Übung einen Namen.'); return; }
        if (!tr.custom.concat(EXS).some((x) => x.name.toLowerCase() === nm.toLowerCase())) { tr.custom.unshift({ name: nm, group }); save('train'); }
        onPick(nm);
      }} />
      <Btn kind="ghost" title="Abbrechen" onPress={onCancel} />
    </>
  );
}

function Finish({ cur, nsets, vol, close }: { cur: string; nsets: number; vol: number; close: () => void }) {
  const d = day(cur), p = profile();
  // Vorschlag für die Dauer: gemessene Zeit seit der ersten Übung, sonst etwa 2,5 Minuten pro Satz
  const measured = d.wstart ? Math.round((Date.now() - d.wstart) / 60000) : 0;
  const guess = d.wmin || (measured >= 10 && measured <= 180 ? measured : Math.max(10, Math.round((nsets * 2.5) / 5) * 5));
  const [min, setMin] = useState(String(guess));
  const [met, setMet] = useState(d.wmet || 5);
  const [err, setErr] = useState('');
  const kcal = trainKcal(p, num(min), met);
  return (
    <>
      <Txt><Txt bold>{d.workout.length}</Txt> Übungen · <Txt bold>{nsets}</Txt> Sätze · <Txt bold>{thousands(vol)}</Txt> kg bewegt</Txt>
      <Field label="Dauer in Minuten (mit Pausen)" keyboardType="number-pad" value={min} onChangeText={setMin} selectTextOnFocus />
      <Choice label="Wie anstrengend war es?" value={met} onChange={setMet} options={METS} />
      <Txt small muted>{met === 3.5 ? 'Locker: lange Pausen, leichte Gewichte, Technik.' : met === 5 ? 'Normal: typisches Krafttraining mit üblichen Pausen.' : 'Hart: schwere Grundübungen, kurze Pausen oder Supersätze.'}</Txt>
      <Txt><Txt bold>≈ {r0(kcal)} kcal</Txt> <Txt muted>zusätzlich verbrannt</Txt></Txt>
      <Txt small muted>Schätzung aus Dauer, Anstrengung und deinem Gewicht von {n1(p.weight)} kg. Die Kalorien kommen zu deinem Tagesziel dazu.</Txt>
      <ErrText text={err} />
      <Row>
        <Btn flex kind="ghost" title="Abbrechen" onPress={close} />
        <Btn flex kind="pri" title={d.done ? 'Speichern' : 'Abschließen'} onPress={() => {
          const m = r0(num(min));
          if (m < 1 || m > 600) { setErr('Gib eine Dauer zwischen 1 und 600 Minuten ein.'); return; }
          d.done = true; d.wmin = m; d.wmet = met; d.wkcal = Math.round(trainKcal(p, m, met));
          saveDay(cur); close();
        }} />
      </Row>
    </>
  );
}

type ActPreset = { name: string; min: number; levels: [string, number][] };
/**
 * MET-Richtwerte nach dem Compendium of Physical Activities, für ein ganzes Training inklusive Pausen.
 * Je Aktivität drei Stufen, weil z. B. reines Techniktraining viel weniger verbraucht als Sparring.
 */
const ACT_PRESETS: ActPreset[] = [
  { name: 'Kickboxen', min: 90, levels: [['Technik', 5], ['Normal', 7.5], ['Sparring', 10]] },
  { name: 'Laufen', min: 30, levels: [['Locker', 7], ['Normal', 9], ['Schnell', 11]] },
  { name: 'Radfahren', min: 45, levels: [['Locker', 4.5], ['Normal', 6.5], ['Zügig', 9]] },
  { name: 'Schwimmen', min: 45, levels: [['Locker', 5.5], ['Normal', 7], ['Zügig', 9.5]] },
  { name: 'Spazieren', min: 60, levels: [['Gemütlich', 3], ['Normal', 3.5], ['Flott', 4.5]] },
];

function ActForm({ cur, id, close }: { cur: string; id?: string; close: () => void }) {
  const d = day(cur);
  const ed = (d.acts || []).find((x) => x.id === id);
  const [name, setName] = useState(ed?.name ?? '');
  const [min, setMin] = useState(ed?.min ? String(ed.min) : '');
  const [kcal, setKcal] = useState(ed ? String(ed.kcal) : '');
  const [err, setErr] = useState('');
  // Vorlage gewählt: Kalorien rechnen sich aus Dauer, Stufe und Körpergewicht, bis man sie selbst ändert
  const [met, setMet] = useState<number | null>(null);
  const preset = ACT_PRESETS.find((x) => x.name === name);
  const calc = (m: string, mt: number) => String(r0(trainKcal(profile(), num(m), mt)));
  const usePreset = (x: ActPreset) => { const m = min || String(x.min); const mt = x.levels[1][1]; setName(x.name); setMin(m); setMet(mt); setKcal(calc(m, mt)); };
  return (
    <>
      {!ed && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {ACT_PRESETS.map((x) => <Btn key={x.name} small kind={name === x.name ? 'pri' : undefined} title={x.name} onPress={() => usePreset(x)} />)}
        </View>
      )}
      {preset && met != null && (
        <Choice label="Wie hart war es?" value={met} onChange={(v) => { setMet(v); setKcal(calc(min, v)); }}
          options={preset.levels.map(([l, v]) => [v, l] as [number, string])} />
      )}
      <Field label="Was hast du gemacht?" value={name} onChangeText={(v) => { setName(v); setMet(null); }} placeholder="z. B. Kickboxen" autoCorrect={false} />
      <Row>
        <Field flex label="Dauer in Minuten" keyboardType="number-pad" value={min} onChangeText={(v) => { setMin(v); if (met) setKcal(calc(v, met)); }} placeholder="60" />
        <Field flex label="Verbrannte kcal (geschätzt)" keyboardType="number-pad" value={kcal} onChangeText={(v) => { setKcal(v); setMet(null); }} placeholder="500" />
      </Row>
      <Txt small muted>Die Kalorien kommen zu deinem Tagesziel dazu. Bei den Vorlagen rechnet die App den Mehrverbrauch aus Dauer, Stufe und deinem Gewicht (MET-Werte, ohne Ruheverbrauch). Du kannst die Kalorien jederzeit selbst eintragen, dann gilt dein Wert.</Txt>
      <ErrText text={err} />
      <Row>
        {ed && <Btn kind="danger" title="Löschen" onPress={() => { d.acts = (d.acts || []).filter((x) => x.id !== ed.id); saveDay(cur); close(); }} />}
        <Btn flex kind="ghost" title="Abbrechen" onPress={close} />
        <Btn flex kind="pri" title="Speichern" onPress={() => {
          const nm = name.trim(), k = r0(num(kcal)), m = Math.max(0, r0(num(min)));
          if (!nm) { setErr('Gib der Aktivität einen Namen.'); return; }
          if (k < 1 || k > 10000) { setErr('Gib die geschätzten Kalorien ein, zum Beispiel 500.'); return; }
          const a: Activity = { id: ed?.id || uid(), name: nm, min: m, kcal: k };
          d.acts = ed ? (d.acts || []).map((x) => (x.id === a.id ? a : x)) : [...(d.acts || []), a];
          saveDay(cur); close();
        }} />
      </Row>
    </>
  );
}
