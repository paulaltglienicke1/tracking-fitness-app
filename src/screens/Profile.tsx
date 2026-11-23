import React, { useEffect, useState } from 'react';
import { Share, View } from 'react-native';
import { num, r0, shortDate, stepKcal, targets } from '../calc';
import { Expenditure, NEED_DAYS, NEED_WEIGHS, WINDOW, refreshExpenditure } from '../expenditure';
import { backupInfo, backupNow, backupSupported, chooseBackupFolder, restoreLatest } from '../backup';
import { exportAll, importAll, profile, save } from '../store';
import { useT } from '../theme';
import { Profile as P } from '../types';
import { Btn, Card, Choice, ErrText, Field, H2, Row, Seg, Sheet, Txt } from '../ui';
import { Progress } from './Progress';

export function Profile() {
  const [view, setView] = useState<'progress' | 'data'>(profile().set ? 'progress' : 'data');
  return (
    <>
      <Seg value={view} onChange={setView} options={[['progress', 'Fortschritt'], ['data', 'Meine Daten']]} />
      {view === 'progress' ? <Progress /> : <ProfileData />}
    </>
  );
}

function ProfileData() {
  const t = useT();
  const p = profile();
  const tg = targets(p, 0);
  const [imp, setImp] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const setNum = (k: 'age' | 'weight' | 'height') => (v: string) => { const n = num(v); if (n > 0) { p[k] = n; p.set = true; save('profile'); } };
  const set = <K extends keyof P>(k: K, v: P[K]) => { p[k] = v; p.set = true; save('profile'); };
  const str = (x: number) => String(x).replace('.', ',');
  const rows: [string, string][] = [...(tg.measured ? [
    ['Verbrauch (gemessen)', r0(p.tdee || 0) + ' kcal'],
  ] as [string, string][] : [
    ['Grundumsatz (Ruhe)', r0(tg.bmr) + ' kcal'], ['Tagesverbrauch ohne Schritte', r0(tg.base) + ' kcal'],
  ] as [string, string][]),
    [(p.goal === 'lose' ? 'Defizit' : p.goal === 'gain' ? 'Überschuss' : 'Anpassung') + ' pro Tag', (tg.adj > 0 ? '+' : '') + r0(tg.adj) + ' kcal'],
  ];
  return (
    <>
      <Card>
        <H2>Deine Daten</H2>
        <Choice label="Geschlecht (für die Formel)" value={p.sex} onChange={(v) => set('sex', v)} options={[['m', 'Männlich'], ['w', 'Weiblich']]} />
        <Row>
          <Field flex label="Alter (Jahre)" keyboardType="number-pad" defaultValue={str(p.age)} onChangeText={setNum('age')} />
          <Field flex label="Gewicht (kg)" keyboardType="decimal-pad" defaultValue={str(p.weight)} onChangeText={setNum('weight')} />
          <Field flex label="Größe (cm)" keyboardType="number-pad" defaultValue={str(p.height)} onChangeText={setNum('height')} />
        </Row>
        <Choice label="Alltag ohne Sport und Schritte" value={p.activity} onChange={(v) => set('activity', v)} options={[[1.2, 'Sitzend, z. B. Büro'], [1.35, 'Viel auf den Beinen'], [1.5, 'Körperliche Arbeit']]} />
        <Choice label="Ziel" value={p.goal} onChange={(v) => set('goal', v)} options={[['lose', 'Abnehmen'], ['hold', 'Halten'], ['gain', 'Zunehmen']]} />
        <Choice label="Eiweiß pro kg Körpergewicht" value={p.protKg || 2} onChange={(v) => set('protKg', v)} options={[[1.6, '1,6 g'], [1.8, '1,8 g'], [2, '2 g'], [2.2, '2,2 g']]} />
        {p.goal !== 'hold' && <Choice label="Tempo pro Woche" value={p.rate} onChange={(v) => set('rate', v)} options={[[0.25, '0,25 kg'], [0.5, '0,5 kg'], [0.75, '0,75 kg']]} />}
      </Card>
      <RealBurn />
      <Card>
        <H2>Dein Kalorienziel</H2>
        <View style={{ gap: 6 }}>
          {rows.map(([l, v]) => <Row key={l} between><Txt style={{ flex: 1 }}>{l}</Txt><Txt bold>{v}</Txt></Row>)}
          <Row between><Txt bold style={{ flex: 1 }}>Dein Grundziel</Txt><Txt bold>{r0(tg.goalBase)} kcal</Txt></Row>
        </View>
        {!tg.measured && <Txt small muted>Dazu kommen jeden Tag die Kalorien aus deinen Schritten. 10.000 Schritte sind bei dir etwa {r0(stepKcal(p, 10000))} kcal. Eiweiß {r0(tg.p)} g, Kohlenhydrate {r0(tg.c)} g, Fett {r0(tg.f)} g als Grundziel.</Txt>}
        {tg.measured && <Txt small muted>Dein Tagesziel ist fest: gemessener Verbrauch plus Anpassung. Schritte und Training stecken schon im Messwert. Eiweiß {r0(tg.p)} g, Kohlenhydrate {r0(tg.c)} g, Fett {r0(tg.f)} g.</Txt>}
        {tg.floor && <Txt small color={t.warn}>Rechnerisch läge das Ziel unter 1.200 kcal. Die App bleibt bei 1.200 kcal. Wähle ein langsameres Tempo.</Txt>}
        <Txt small muted>Berechnet mit der Mifflin-St-Jeor-Formel. Das sind Schätzwerte und kein medizinischer Rat.</Txt>
        <Txt small muted>Nährwerte: Schweizer Nährwertdatenbank des BLV (naehrwertdaten.ch) und Open Food Facts (ODbL).</Txt>
      </Card>
      <Card>
        <H2>Speicher</H2>
        <Txt>Deine Einträge liegen nur auf diesem Gerät.</Txt>
        {backupSupported && <AutoBackup />}
        <Txt small muted>Von Hand: Sicherung als Text teilen, zum Beispiel als Nachricht an dich selbst, und später wieder einfügen.</Txt>
        <Row>
          <Btn flex title="Sicherung teilen" onPress={async () => { try { await Share.share({ message: await exportAll() }); } catch {} }} />
          <Btn flex title="Einspielen" onPress={() => { setMsg(''); setImp(''); }} />
        </Row>
      </Card>
      <Sheet visible={imp !== null} onClose={() => setImp(null)} title="Sicherung einspielen">
        <Txt small muted>Füge den Sicherungstext ein. Vorhandene Einträge mit gleichem Datum werden ersetzt.</Txt>
        <Field label="Sicherungstext" value={imp ?? ''} onChangeText={setImp} multiline style={{ minHeight: 140, textAlignVertical: 'top' }} autoCorrect={false} autoCapitalize="none" />
        <ErrText text={msg} />
        <Row>
          <Btn flex kind="ghost" title="Abbrechen" onPress={() => setImp(null)} />
          <Btn flex kind="pri" title="Einspielen" onPress={async () => {
            try { const n = await importAll(imp ?? ''); if (n) setImp(null); else setMsg('Keine passenden Daten gefunden.'); } catch { setMsg('Das ist kein gültiger Sicherungstext.'); }
          }} />
        </Row>
      </Sheet>
    </>
  );
}

/** Automatische Sicherung in einen Ordner auf dem Handy (nur Android). */
function AutoBackup() {
  const t = useT();
  const [info, setInfo] = useState<{ dir?: string; last?: string } | null>(null);
  const [msg, setMsg] = useState('');
  const refresh = () => backupInfo().then(setInfo);
  useEffect(() => { refresh(); }, []);
  if (!info) return null;
  const run = async (f: () => Promise<string>) => { setMsg(''); try { setMsg(await f()); } catch { setMsg('Das hat nicht geklappt. Wähl den Ordner bitte noch einmal.'); } refresh(); };
  return (
    <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: t.line, paddingTop: 10 }}>
      <Txt bold>Automatische Sicherung</Txt>
      {info.dir
        ? <Txt small muted>Aktiv. Die App sichert beim Öffnen und Schließen in deinen Ordner und behält die letzten 14 Tage.{info.last ? ' Letzte Sicherung: ' + shortDate(info.last) : ''}</Txt>
        : <Txt small muted>Wähl einmal einen Ordner, zum Beispiel einen neuen Ordner „Fitness-Sicherung“ in „Download“. Die Sicherungen bleiben dort auch, wenn du die App löschst.</Txt>}
      <Row>
        <Btn flex small kind={info.dir ? undefined : 'pri'} title={info.dir ? 'Ordner ändern' : 'Ordner wählen'} onPress={() => run(async () => (await chooseBackupFolder()) ? 'Ordner gespeichert, erste Sicherung angelegt.' : '')} />
        {info.dir && <Btn flex small title="Jetzt sichern" onPress={() => run(async () => 'Gesichert: ' + (await backupNow()))} />}
      </Row>
      {info.dir && <Btn small kind="ghost" title="Neueste Sicherung einspielen" onPress={() => run(async () => { const r = await restoreLatest(); return r.n + ' Einträge aus ' + r.file + ' eingespielt.'; })} />}
      {msg ? <Txt small color={msg.startsWith('Das hat') ? t.warn : t.good}>{msg}</Txt> : null}
    </View>
  );
}

/** Echter Verbrauch aus Gewicht und Essen, mit Schalter fürs Tagesziel. */
function RealBurn() {
  const t = useT();
  const p = profile();
  const [r, setR] = useState<Expenditure | null>(null);
  useEffect(() => { refreshExpenditure().then(setR).catch(() => {}); }, []);
  const sign = (x: number) => (x > 0 ? '+' : x < 0 ? '−' : '±') + String(Math.round(Math.abs(x) * 100) / 100).replace('.', ',');
  return (
    <Card>
      <H2>Dein echter Verbrauch</H2>
      {!r ? <Txt muted>Wird berechnet …</Txt> : r.ok ? (
        <>
          <Row between><Txt style={{ flex: 1 }}>Gemessen aus Gewicht und Essen</Txt><Txt bold color={t.accent}>{r0(r.tdee!)} kcal</Txt></Row>
          <Row between><Txt small muted style={{ flex: 1 }}>Zum Vergleich: Formel mit Schritten und Training</Txt><Txt small muted>{r0(r.formula!)} kcal</Txt></Row>
          <Txt small muted>Letzte {WINDOW} Tage: Schnitt {r0(r.intake!)} kcal gegessen an {r.days} Tagen, Gewichtstrend {sign(r.trendKgWeek!)} kg pro Woche aus {r.weighs} Messungen.</Txt>
          <Choice label="Tagesziel rechnen mit" value={p.adaptive ? 1 : 0} onChange={(v) => { p.adaptive = v === 1; save('profile'); setR({ ...r }); }}
            options={[[1, 'Gemessenem Verbrauch'], [0, 'Formel']]} />
        </>
      ) : (
        <>
          <Txt>Noch zu wenig Daten. Die App braucht in den letzten {WINDOW} Tagen mindestens {NEED_DAYS} vollständig eingetragene Tage und {NEED_WEIGHS} Messungen über mindestens 10 Tage.</Txt>
          <Txt small muted>Stand: {r.days} von {NEED_DAYS} Tagen, {r.weighs} von {NEED_WEIGHS} Messungen. Am besten jeden Morgen wiegen und alles eintragen, dann steht hier nach etwa zwei Wochen dein echter Verbrauch.</Txt>
        </>
      )}
    </Card>
  );
}
