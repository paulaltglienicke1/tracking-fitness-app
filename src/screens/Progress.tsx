import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { iso, n1, num, r0, shiftDay, shortDate, sum, targets, thousands } from '../calc';
import { Chart, Pt } from '../Chart';
import { day, loadMany, profile, ready, save, wlog } from '../store';
import { Btn, Card, Choice, ErrText, Field, H2, Row, Seg, Sheet, Txt } from '../ui';

type Range = '14' | '30' | '90';

export function Progress() {
  const [range, setRange] = useState<Range>('30');
  const [wOpen, setWOpen] = useState(false);
  const [ex, setEx] = useState('');
  const today = iso(new Date());
  const n = +range;
  const dates = Array.from({ length: n }, (_, i) => shiftDay(today, i - n + 1));
  useEffect(() => { loadMany(dates.map((d) => 'day-' + d)); }, [range]);
  const loaded = dates.every((d) => ready('day-' + d));
  const p = profile(), tg = targets(p, 0), W = wlog().w;

  // Gewicht
  const wPts: Pt[] = dates.map((d) => ({ label: shortDate(d), v: W[d] ?? null }));
  const wVals = wPts.filter((x) => x.v != null) as { label: string; v: number }[];
  const wDiff = wVals.length > 1 ? wVals[wVals.length - 1].v - wVals[0].v : 0;

  // Kalorien und Eiweiß pro Tag (nur Tage mit Einträgen)
  const eaten = dates.map((d) => { const m = day(d).meals; return m.length ? sum(m) : null; });
  const kPts: Pt[] = dates.map((d, i) => ({ label: shortDate(d), v: eaten[i] ? r0(eaten[i]!.k) : null }));
  const pPts: Pt[] = dates.map((d, i) => ({ label: shortDate(d), v: eaten[i] ? Math.round(eaten[i]!.p * 10) / 10 : null }));
  const logged = eaten.filter((x) => x) as { k: number; p: number }[];
  const avgK = logged.length ? logged.reduce((a, x) => a + x.k, 0) / logged.length : 0;
  const avgP = logged.length ? logged.reduce((a, x) => a + x.p, 0) / logged.length : 0;

  // Training: schwerster Satz je Übung und Tag
  const count: Record<string, number> = {};
  let trainDays = 0;
  dates.forEach((d) => { const w = day(d).workout; if (w.some((x) => x.sets.some((s) => s.r)) || (day(d).acts || []).length) trainDays++; w.forEach((x) => { if (x.sets.some((s) => s.r)) count[x.name] = (count[x.name] || 0) + 1; }); });
  const exNames = Object.keys(count).sort((a, b) => count[b] - count[a]).slice(0, 8);
  const curEx = exNames.includes(ex) ? ex : exNames[0];
  const tPts: Pt[] = dates.map((d) => {
    const sets = day(d).workout.filter((x) => x.name === curEx).flatMap((x) => x.sets).filter((s) => s.r);
    return { label: shortDate(d), v: sets.length ? Math.max(...sets.map((s) => s.w)) : null };
  });
  const tVals = tPts.filter((x) => x.v != null) as { v: number }[];
  const tDiff = tVals.length > 1 ? tVals[tVals.length - 1].v - tVals[0].v : 0;
  const sign = (x: number) => (x > 0 ? '+' : x < 0 ? '−' : '±') + n1(Math.abs(x));

  return (
    <>
      <Seg value={range} onChange={setRange} options={[['14', '14 Tage'], ['30', '30 Tage'], ['90', '90 Tage']]} />
      <Card>
        <Row between>
          <View style={{ flex: 1 }}><H2>Gewicht</H2></View>
          <Btn small kind="pri" title="Gewicht eintragen" onPress={() => setWOpen(true)} />
        </Row>
        {wVals.length > 0
          ? <Chart kind="line" data={wPts} fmt={(v) => n1(v) + ' kg'} summary={'Aktuell ' + n1(wVals[wVals.length - 1].v) + ' kg' + (wVals.length > 1 ? ' · ' + sign(wDiff) + ' kg in diesem Zeitraum' : ' · Mit dem zweiten Eintrag entsteht eine Linie')} />
          : <Txt muted>Trag dein Gewicht ein, am besten ein- bis zweimal pro Woche morgens. Dann siehst du hier den Verlauf.</Txt>}
      </Card>
      <Card>
        <H2>Kalorien pro Tag</H2>
        {!loaded ? <Txt muted>Lade Einträge …</Txt> : logged.length
          ? <Chart kind="bar" data={kPts} goal={r0(tg.goalBase)} goalLabel="Grundziel" fmt={(v) => thousands(v) + ' kcal'} summary={'Durchschnitt ' + thousands(avgK) + ' kcal an ' + logged.length + (logged.length === 1 ? ' Tag' : ' Tagen') + ' mit Einträgen'} />
          : <Txt muted>In diesem Zeitraum hast du noch keine Mahlzeiten eingetragen.</Txt>}
      </Card>
      <Card>
        <H2>Eiweiß pro Tag</H2>
        {!loaded ? <Txt muted>Lade Einträge …</Txt> : logged.length
          ? <Chart kind="bar" data={pPts} goal={r0(tg.p)} fmt={(v) => n1(v) + ' g'} summary={'Durchschnitt ' + n1(avgP) + ' g · Ziel ' + r0(tg.p) + ' g (2 g pro kg)'} />
          : <Txt muted>Sobald du Mahlzeiten einträgst, siehst du hier, ob du dein Eiweißziel von {r0(tg.p)} g triffst.</Txt>}
      </Card>
      <Card>
        <H2>Training</H2>
        {!loaded ? <Txt muted>Lade Einträge …</Txt> : exNames.length ? (
          <>
            <Txt><Txt bold>{trainDays}</Txt> {trainDays === 1 ? 'Trainingstag' : 'Trainingstage'} in diesem Zeitraum</Txt>
            <Choice label="Übung" value={curEx} onChange={setEx} options={exNames.map((x) => [x, x] as [string, string])} />
            <Chart key={curEx} kind="line" data={tPts} fmt={(v) => n1(v) + ' kg'} summary={'Schwerster Satz: ' + n1(tVals[tVals.length - 1].v) + ' kg' + (tVals.length > 1 ? ' · ' + sign(tDiff) + ' kg in diesem Zeitraum' : '')} />
          </>
        ) : trainDays ? <Txt><Txt bold>{trainDays}</Txt> {trainDays === 1 ? 'Tag' : 'Tage'} mit Aktivität in diesem Zeitraum. Für Kraftübungen erscheint hier der Verlauf deines schwersten Satzes.</Txt> : <Txt muted>In diesem Zeitraum ist kein Training eingetragen. Pro Übung siehst du hier, wie sich dein schwerster Satz entwickelt.</Txt>}
      </Card>
      {wOpen && <WeightSheet onClose={() => setWOpen(false)} />}
    </>
  );
}

function WeightSheet({ onClose }: { onClose: () => void }) {
  const today = iso(new Date());
  const L = wlog(), p = profile();
  const [v, setV] = useState(L.w[today] ? String(L.w[today]).replace('.', ',') : '');
  const [err, setErr] = useState('');
  return (
    <Sheet visible onClose={onClose} title="Gewicht heute">
      <Field label="Gewicht in kg" keyboardType="decimal-pad" value={v} onChangeText={setV} placeholder={String(p.weight).replace('.', ',')} />
      <Txt small muted>Das Gewicht wird auch ins Profil übernommen. Kalorien- und Eiweißziel rechnen dann damit.</Txt>
      <ErrText text={err} />
      <Row>
        {L.w[today] != null && <Btn kind="danger" title="Löschen" onPress={() => { delete L.w[today]; save('log'); onClose(); }} />}
        <Btn flex kind="ghost" title="Abbrechen" onPress={onClose} />
        <Btn flex kind="pri" title="Speichern" onPress={() => {
          const kg = Math.round(num(v) * 10) / 10;
          if (kg < 20 || kg > 400) { setErr('Gib ein Gewicht zwischen 20 und 400 kg ein.'); return; }
          L.w[today] = kg; save('log');
          p.weight = kg; p.set = true; save('profile');
          onClose();
        }} />
      </Row>
    </Sheet>
  );
}
