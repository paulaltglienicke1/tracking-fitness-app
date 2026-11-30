import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { amountLabel, dayBurn, etot, iso, macroLine, n1, num, r0, round1, shiftDay, shortDate, sum, targets, uid } from '../calc';
import { DISHES, SLOTS, slotName, STD } from '../data';
import { FOOD_DB, normSearch } from '../foodsdb';
import { cachedOff, loadOffCache, offSearch, OffFood } from '../off';
import { Scanner } from '../Scanner';
import { day, foods, load, loadMany, profile, ready, save, saveDay } from '../store';
import { useT } from '../theme';
import { Entry, Food as FoodT, FoodBase, Part } from '../types';
import { Bar, Btn, Card, Choice, ErrText, Field, H2, Input, Item, Row, Seg, Sheet, Thumb, Txt } from '../ui';

type Pickable = FoodBase & { missing?: boolean; off?: boolean };
/** Wohin die Auswahl geht: in eine Tagesmahlzeit (slot) oder in eine gespeicherte Mahlzeit (ohne slot). */
type Target = { slot?: string; editId?: string };
type Mode =
  | null
  | { t: 'new' }
  | { t: 'add'; to: Target }
  | { t: 'pick'; to: Target; food: Pickable }
  | { t: 'form'; to?: Target; edit?: FoodT }
  | { t: 'entry'; id: string }
  | { t: 'scan'; to: Target }
  | { t: 'slotSave'; slot: string };

const per = (f: FoodBase) => (f.unit === 'g' ? (f.ml ? 'pro 100 ml' : 'pro 100 g') : 'pro Portion');
const str = (x: number) => String(x).replace('.', ',');
const partsLine = (parts?: Part[]) => (parts && parts.length ? parts.map((x) => x.name + ' ' + amountLabel(x)).join(', ') : undefined);
const toPart = (e: Entry | Part): Part => ({ name: e.name, unit: e.unit, ml: e.ml, amount: e.amount, disp: e.disp, img: e.img, parts: e.parts, k: e.k, p: e.p, c: e.c, f: e.f });

export function Food({ cur, openSlot, clearOpenSlot }: { cur: string; openSlot?: string; clearOpenSlot: () => void }) {
  const t = useT();
  const [sub, setSub] = useState<'tag' | 'saved'>('tag');
  const [mode, setMode] = useState<Mode>(null);
  const [basket, setBasket] = useState<Part[]>([]);
  const [mealName, setMealName] = useState('');
  const [asMeal, setAsMeal] = useState(false);
  const close = () => { setMode(null); setBasket([]); setMealName(''); setAsMeal(false); };
  const openAdd = (to: Target) => { setBasket([]); setMealName(''); setAsMeal(false); setMode({ t: 'add', to }); };
  useEffect(() => {
    if (openSlot) { setSub('tag'); openAdd({ slot: openSlot }); clearOpenSlot(); }
  }, [openSlot]);

  const d = day(cur), p = profile(), tg = targets(p, d.steps, dayBurn(d)), e = sum(d.meals);
  // Vortag für „wie gestern“
  const prev = shiftDay(cur, -1);
  useEffect(() => { load('day-' + prev); }, [prev]);
  const y = ready('day-' + prev) ? day(prev) : null;
  const copyFrom = (slot?: string) => {
    if (!y) return;
    y.meals.filter((m) => !slot || m.slot === slot).forEach((m) => d.meals.push({ ...m, id: uid() }));
    saveDay(cur);
  };
  const items = foods().items;

  /** Trägt die Auswahl ein. Gibt einen Fehlertext zurück, wenn etwas fehlt. */
  function commit(to: Target, list: Part[], meal: boolean, name: string): string {
    if (!list.length) return 'Wähle zuerst mindestens ein Produkt aus.';
    if (to.slot && !meal) {
      list.forEach((x) => d.meals.push({ id: uid(), slot: to.slot as string, ...x }));
      saveDay(cur); close(); return '';
    }
    const nm = name.trim();
    if (!nm) return 'Gib der Mahlzeit einen Namen.';
    const tt = sum(list);
    const mealFood: FoodT = { id: to.editId || uid(), name: nm, unit: 'portion', k: r0(tt.k), p: round1(tt.p), c: round1(tt.c), f: round1(tt.f), parts: list };
    const i = items.findIndex((x) => x.id === mealFood.id);
    if (i >= 0) items[i] = mealFood; else items.unshift(mealFood);
    save('foods');
    if (to.slot) { d.meals.push({ ...mealFood, id: uid(), slot: to.slot, amount: 1 }); saveDay(cur); }
    close(); return '';
  }
  function editSaved(f: FoodT) {
    if (f.parts && f.parts.length) { setBasket(f.parts.map(toPart)); setMealName(f.name); setAsMeal(true); setMode({ t: 'add', to: { editId: f.id } }); }
    else setMode({ t: 'form', edit: f });
  }

  const title = !mode ? '' : mode.t === 'new' ? 'Neu anlegen'
    : mode.t === 'add' ? (mode.to.slot ? slotName(mode.to.slot) + ': hinzufügen' : mode.to.editId ? 'Mahlzeit bearbeiten' : 'Mahlzeit aus Produkten')
    : mode.t === 'pick' ? mode.food.name : mode.t === 'form' ? (mode.edit ? 'Lebensmittel bearbeiten' : 'Neues Lebensmittel')
    : mode.t === 'entry' ? (d.meals.find((m) => m.id === mode.id)?.name ?? '') : mode.t === 'scan' ? 'Barcode scannen' : 'Als Mahlzeit speichern';

  return (
    <>
      <Seg value={sub} onChange={setSub} options={[['tag', 'Tagebuch'], ['saved', 'Meine Mahlzeiten']]} />
      {sub === 'saved' ? (
        <Card>
          <Row between><H2>Gespeichert</H2><Btn small kind="pri" title="Neu" onPress={() => setMode({ t: 'new' })} /></Row>
          {items.length ? (
            <View>{items.map((f, i) => <Item key={f.id} first={i === 0} left={<Thumb uri={f.img} />} title={f.name} sub={macroLine(f) + ' · ' + per(f)} sub2={partsLine(f.parts)} right={<Txt bold>{r0(f.k)} kcal</Txt>} onPress={() => editSaved(f)} />)}</View>
          ) : <Txt muted>Hier landen Lebensmittel und Mahlzeiten, die du öfter isst. Stell dir zum Beispiel einen Shake aus mehreren Produkten zusammen.</Txt>}
        </Card>
      ) : (
        <>
          <Card>
            <Row between><Txt><Txt bold>{r0(e.k)}</Txt> von {r0(tg.kcal)} kcal</Txt><Txt small muted>{macroLine(e)}</Txt></Row>
            <Bar value={e.k} max={tg.kcal} color={e.k > tg.kcal ? t.warn : t.accent} />
            {!d.meals.length && y && y.meals.length > 0 && (
              <Pressable accessibilityRole="button" onPress={() => copyFrom()} hitSlop={6}>
                <Txt small color={t.accent}>Ganzen Tag wie gestern übernehmen ({r0(sum(y.meals).k)} kcal)</Txt>
              </Pressable>
            )}
          </Card>
          {SLOTS.map(([id, name]) => {
            const l = d.meals.filter((m) => m.slot === id);
            return (
              <Card key={id}>
                <Row between><H2>{name}</H2><Txt><Txt bold>{r0(sum(l).k)}</Txt> kcal</Txt></Row>
                {l.length > 0 && <View>{l.map((m, i) => { const y = etot(m); return <Item key={m.id} first={i === 0} left={<Thumb uri={m.img} />} title={m.name} sub={amountLabel(m) + ' · ' + macroLine(y)} sub2={partsLine(m.parts)} right={<Txt bold>{r0(y.k)}</Txt>} onPress={() => setMode({ t: 'entry', id: m.id })} />; })}</View>}
                <Row>
                  <Btn small kind="pri" title="Hinzufügen" onPress={() => openAdd({ slot: id })} />
                  {l.length > 1 && <Btn small title="Als Mahlzeit speichern" onPress={() => setMode({ t: 'slotSave', slot: id })} />}
                  {!l.length && d.meals.length > 0 && y && y.meals.some((m) => m.slot === id) && (
                    <Pressable accessibilityRole="button" onPress={() => copyFrom(id)} hitSlop={6} style={{ flex: 1, alignItems: 'flex-end' }}>
                      <Txt small color={t.accent}>Wie gestern · {r0(sum(y.meals.filter((m) => m.slot === id)).k)} kcal</Txt>
                    </Pressable>
                  )}
                </Row>
              </Card>
            );
          })}
        </>
      )}

      <Sheet visible={!!mode} onClose={close} title={title}>
        {mode?.t === 'new' && (
          <>
            <Btn kind="pri" title="Mahlzeit aus Produkten zusammenstellen" onPress={() => openAdd({})} />
            <Txt small muted>Zum Beispiel ein Shake aus Milch, Whey, Erdnussbutter und Haferflocken. Die Nährwerte werden zusammengerechnet.</Txt>
            <Btn title="Einzelnes Lebensmittel mit eigenen Werten" onPress={() => setMode({ t: 'form' })} />
            <Btn kind="ghost" title="Abbrechen" onPress={close} />
          </>
        )}
        {mode?.t === 'add' && (
          <AddList to={mode.to} go={setMode} close={close} basket={basket} setBasket={setBasket} asMeal={asMeal} setAsMeal={setAsMeal} mealName={mealName} setMealName={setMealName}
            onCommit={() => commit(mode.to, basket, asMeal || !mode.to.slot, mealName)}
            onDelete={mode.to.editId ? () => { const F = foods(); F.items = F.items.filter((x) => x.id !== mode.to.editId); save('foods'); close(); } : undefined} />
        )}
        {mode?.t === 'pick' && (
          <PickForm key={mode.food.name} food={mode.food} to={mode.to} hasBasket={basket.length > 0}
            onBack={() => setMode({ t: 'add', to: mode.to })}
            onMore={(part, keep) => { keepFood(mode.food, keep); setBasket([...basket, part]); setMode({ t: 'add', to: mode.to }); }}
            onDone={(part, keep) => { keepFood(mode.food, keep); return commit(mode.to, [...basket, part], asMeal, mealName); }} />
        )}
        {mode?.t === 'form' && <FoodForm edit={mode.edit} close={() => (mode.to ? setMode({ t: 'add', to: mode.to }) : close())} onCreated={mode.to ? (f) => setMode({ t: 'pick', to: mode.to as Target, food: f }) : undefined} />}
        {mode?.t === 'entry' && <EntryForm cur={cur} id={mode.id} close={close} />}
        {mode?.t === 'scan' && <Scanner onBack={() => setMode({ t: 'add', to: mode.to })} onFound={(f) => setMode({ t: 'pick', to: mode.to, food: f })} />}
        {mode?.t === 'slotSave' && <SlotSave cur={cur} slot={mode.slot} close={close} />}
      </Sheet>
    </>
  );
}

/** Speichert ein Online-Produkt in „Meine Mahlzeiten“, wenn gewünscht und noch nicht vorhanden. */
function keepFood(f: Pickable, keep: boolean) {
  const items = foods().items;
  if (!keep || items.some((x) => x.name === f.name)) return;
  items.unshift({ id: uid(), name: f.name, unit: f.unit, ml: f.ml, portions: f.portions, img: f.img, k: f.k, p: f.p, c: f.c, f: f.f });
  save('foods');
}

function FoodRow({ f, first, onPress }: { f: FoodBase; first: boolean; onPress: () => void }) {
  return <Item first={first} left={<Thumb uri={f.img} />} title={f.name} sub={macroLine(f)} sub2={partsLine(f.parts)} onPress={onPress} right={<View style={{ alignItems: 'flex-end' }}><Txt small bold>{r0(f.k)} kcal</Txt><Txt small muted>{per(f)}</Txt></View>} />;
}

function Check({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const t = useT();
  return <Row between><Txt style={{ flex: 1 }}>{label}</Txt><Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ true: t.accent, false: t.line }} /></Row>;
}

function AddList(props: {
  to: Target; go: (m: Mode) => void; close: () => void; basket: Part[]; setBasket: (b: Part[]) => void;
  asMeal: boolean; setAsMeal: (v: boolean) => void; mealName: string; setMealName: (v: string) => void; onCommit: () => string; onDelete?: () => void;
}) {
  const { to, go, close, basket, setBasket, asMeal, setAsMeal, mealName, setMealName, onCommit, onDelete } = props;
  const t = useT();
  const [q, setQ] = useState('');
  const [online, setOnline] = useState<OffFood[] | null>(null);
  const [state, setState] = useState<'' | 'load' | 'err'>('');
  const [err, setErr] = useState('');
  const ql = normSearch(q.trim());
  const match = (n: string) => normSearch(n).includes(ql);
  // 1. Selbst erstellte Mahlzeiten (aus mehreren Zutaten), 2. oft gegessen (letzte 30 Tage) und gespeicherte Produkte,
  // 3. gängige Lebensmittel und Gerichte vom Imbiss, danach online und die große Datenbank
  const saved = foods().items.filter((f) => match(f.name) && f.id !== to.editId);
  const mine = saved.filter((f) => f.parts && f.parts.length);
  const [hist, setHist] = useState<{ f: FoodBase; n: number }[]>([]);
  useEffect(() => {
    const today = iso(new Date());
    const dates = Array.from({ length: 30 }, (_, i) => shiftDay(today, -i));
    loadMany(dates.map((d) => 'day-' + d)).then(() => {
      const cnt = new Map<string, { f: FoodBase; n: number }>();
      dates.forEach((d) => day(d).meals.forEach((m) => {
        if (m.parts && m.parts.length) return;
        const key = normSearch(m.name);
        const { id, slot, amount, disp, ...base } = m as any;
        const e = cnt.get(key); if (e) e.n++; else cnt.set(key, { f: base as FoodBase, n: 1 });
      }));
      setHist([...cnt.values()].sort((a, b) => b.n - a.n));
    }).catch(() => {});
  }, []);
  const mineNames0 = new Set(mine.map((f) => normSearch(f.name)));
  const freqOf = (n: string) => hist.find((h) => normSearch(h.f.name) === normSearch(n))?.n || 0;
  const products = saved.filter((f) => !(f.parts && f.parts.length));
  const often: FoodBase[] = [...products, ...hist.map((h) => h.f).filter((f) => !products.some((x) => normSearch(x.name) === normSearch(f.name)))]
    .filter((f) => match(f.name) && !mineNames0.has(normSearch(f.name)))
    .sort((a, b) => freqOf(b.name) - freqOf(a.name)).slice(0, ql ? 15 : 8);
  const common = (ql ? [...DISHES, ...STD] : [...STD, ...DISHES]).filter((f) => match(f.name));
  // Große Datenbank erst ab zwei Buchstaben durchsuchen; beste Treffer zuerst (Namensanfang, Wortanfang, rohe Grundform, kurzer Name)
  const dbAll = ql.length < 2 ? [] : FOOD_DB.filter((f) => f.search.includes(ql)).map((f) => {
    const n = normSearch(f.name);
    const rank = n.startsWith(ql) ? 0 : new RegExp('(^|[ ,(/-])' + ql.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(n) ? 1 : n.includes(ql) ? 2 : 3;
    return { f, key: rank * 1000 + (n.includes(', roh') ? 0 : 100) + Math.min(99, n.length) };
  }).sort((x, y) => x.key - y.key).map((x) => x.f);
  const db = dbAll.slice(0, 40);
  // Online schon gefundene Produkte (Zwischenspeicher), ohne die, die bei "Meine Mahlzeiten" schon stehen
  const mineNames = new Set([...mine, ...often].map((f) => normSearch(f.name)));
  const cached = ql.length < 2 ? [] : cachedOff((n) => normSearch(n).includes(ql)).filter((f) => !mineNames.has(normSearch(f.name))).slice(0, 15);
  const pick = (food: Pickable) => go({ t: 'pick', to, food });
  const tot = sum(basket);
  const meal = !to.slot;
  const [, setCacheReady] = useState(0);
  useEffect(() => { loadOffCache().then(() => setCacheReady(1)); }, []);
  // Online-Suche startet von selbst, sobald man kurz aufhört zu tippen. Weitertippen bricht die alte Suche ab.
  const ctl = useRef<AbortController | null>(null);
  async function search(manual = false) {
    const term = q.trim();
    if (normSearch(term).length < (manual ? 2 : 3)) return;
    ctl.current?.abort();
    const c = new AbortController(); ctl.current = c;
    setState('load'); setOnline(null);
    try {
      const res = await offSearch(term, c.signal);
      if (c.signal.aborted) return;
      const cachedNames = new Set(cached.map((f) => normSearch(f.name)));
      setOnline(res.filter((f) => !mineNames.has(normSearch(f.name)) && !cachedNames.has(normSearch(f.name)))); setState('');
    } catch { if (!c.signal.aborted) setState('err'); }
  }
  useEffect(() => {
    if (ql.length < 3) { ctl.current?.abort(); return; }
    const h = setTimeout(search, 700);
    return () => clearTimeout(h);
  }, [ql]);
  useEffect(() => () => ctl.current?.abort(), []);
  return (
    <>
      {(basket.length > 0 || meal) && (
        <View style={{ borderWidth: 1, borderColor: t.accent, backgroundColor: t.accentSoft, borderRadius: 14, padding: 12, gap: 8 }}>
          <Row between><Txt bold>{meal ? 'Zutaten' : 'Auswahl'} ({basket.length})</Txt><Txt bold>{r0(tot.k)} kcal</Txt></Row>
          {basket.length ? <Txt small>{macroLine(tot)}</Txt> : <Txt small>Such unten die Produkte aus, die in die Mahlzeit gehören.</Txt>}
          {basket.map((x, i) => (
            <Row key={i + x.name}>
              <Thumb uri={x.img} size={32} />
              <View style={{ flex: 1 }}><Txt>{x.name}</Txt><Txt small muted>{amountLabel(x)} · {r0(etot(x).k)} kcal</Txt></View>
              <Pressable accessibilityRole="button" accessibilityLabel={x.name + ' entfernen'} hitSlop={8} onPress={() => setBasket(basket.filter((_, k) => k !== i))}><Text style={{ color: t.ink, fontSize: 22 }}>×</Text></Pressable>
            </Row>
          ))}
          {!meal && basket.length > 1 && <Check value={asMeal} onChange={setAsMeal} label="Zusammen als eine Mahlzeit speichern" />}
          {(meal || asMeal) && <Field label="Name der Mahlzeit" value={mealName} onChangeText={setMealName} placeholder="z. B. Protein-Shake" autoCorrect={false} />}
          <ErrText text={err} />
          {(basket.length > 0 || meal) && <Btn kind="pri" title={meal ? 'Mahlzeit speichern' : 'In ' + slotName(to.slot as string) + ' eintragen'} onPress={() => setErr(onCommit())} />}
          {onDelete && <Btn kind="danger" title="Mahlzeit löschen" onPress={onDelete} />}
        </View>
      )}
      <Input accessibilityLabel="Lebensmittel suchen" value={q} onChangeText={(v) => { setQ(v); setOnline(null); setState(''); }} placeholder="Produkt suchen" returnKeyType="search" onSubmitEditing={() => { search(true); }} autoCorrect={false} />
      <Row>
        <Btn flex title="Barcode scannen" onPress={() => go({ t: 'scan', to })} />
        <Btn flex title={state === 'err' ? 'Nochmal online suchen' : 'Online suchen'} disabled={normSearch(q.trim()).length < 2 || state === 'load'} onPress={() => { search(true); }} />
      </Row>
      <Btn title="Neu eingeben (Werte von der Packung)" onPress={() => go({ t: 'form', to })} />
      {mine.length > 0 && <View><Txt small muted bold>Meine Mahlzeiten</Txt>{mine.map((f, i) => <FoodRow key={f.id} f={f} first={i === 0} onPress={() => pick(f)} />)}</View>}
      {often.length > 0 && <View><Txt small muted bold>Oft gegessen</Txt>{often.map((f, i) => <FoodRow key={'o' + f.name + i} f={f} first={i === 0} onPress={() => pick(f)} />)}</View>}
      {common.length > 0 && <View><Txt small muted bold>Gängige Lebensmittel und Gerichte (Richtwerte)</Txt>{(ql ? common : common.slice(0, 12)).map((f, i) => <FoodRow key={'c' + f.name} f={f} first={i === 0} onPress={() => pick(f)} />)}</View>}
      {cached.length > 0 && <View><Txt small muted bold>Schon mal gefunden (Open Food Facts)</Txt>{cached.map((f, i) => <FoodRow key={(f.code || f.name) + i} f={f} first={i === 0} onPress={() => pick(f)} />)}</View>}
      {state === 'load' && <Txt small muted>Suche online bei Open Food Facts (Produkte aus dem Supermarkt) …</Txt>}
      {state === 'err' && <Txt small color={t.warn}>Online-Suche gerade nicht erreichbar. Die Treffer auf dem Handy siehst du trotzdem.</Txt>}
      {online && online.length > 0 && (
        <View><Txt small muted bold>Online gefunden · Open Food Facts</Txt>{online.slice(0, 12).map((f, i) => <FoodRow key={(f.code || f.name) + i} f={f} first={i === 0} onPress={() => pick(f)} />)}</View>
      )}
      {online && !online.length && !cached.length && <Txt small muted>Online kein weiteres Produkt mit Nährwerten gefunden. Versuch Marke und Produktname oder scanne den Barcode.</Txt>}
      {db.length > 0 && (
        <View>
          <Txt small muted bold>Schweizer Nährwertdatenbank · {dbAll.length} Treffer</Txt>
          {db.map((f, i) => <FoodRow key={f.name} f={f} first={i === 0} onPress={() => pick(f)} />)}
          {dbAll.length > db.length && <Txt small muted>Es werden die ersten {db.length} gezeigt. Tipp mehr Buchstaben ein, um die Suche einzugrenzen.</Txt>}
        </View>
      )}
      {ql.length < 2 && <Txt small muted>Tipp einen Suchbegriff ein, zum Beispiel Kiwi oder Zwiebel. Dann werden über 1.000 weitere Lebensmittel durchsucht.</Txt>}
      {!mine.length && !often.length && !cached.length && !common.length && !db.length && ql.length >= 2 && !online && state === '' && <Txt muted>Nichts gefunden. Scanne den Barcode oder gib die Werte von der Packung selbst ein.</Txt>}
      <Btn kind="ghost" title="Schließen" onPress={close} />
    </>
  );
}

function PickForm({ food, to, hasBasket, onBack, onMore, onDone }: { food: Pickable; to: Target; hasBasket: boolean; onBack: () => void; onMore: (part: Part, keep: boolean) => void; onDone: (part: Part, keep: boolean) => string }) {
  const t = useT();
  const base = food.unit === 'portion' ? 'Portion' : food.ml ? 'ml' : 'g';
  const portions = food.unit === 'g' ? (food.portions || []).filter((x) => x.g > 0) : [];
  // Einheit 0 = Grundeinheit (g, ml oder Portion), ab 1 = Scheibe, Stück, Glas ...
  const [ui, setUi] = useState(portions.length ? 1 : 0);
  const [a, setA] = useState(portions.length || food.unit === 'portion' ? '1' : '100');
  const [keep, setKeep] = useState(!!food.off);
  const [err, setErr] = useState('');
  const por = ui > 0 ? portions[ui - 1] : null;
  const amount = por ? num(a) * por.g : num(a);
  const tot = etot({ ...food, amount });
  const options: [number, string][] = [[0, base === 'Portion' ? 'Portion' : base], ...portions.map((x, i) => [i + 1, x.label + ' (' + n1(x.g) + ' ' + base + ')'] as [number, string])];
  function part(): Part | null {
    if (!(amount > 0)) { setErr('Gib eine Menge ein.'); return null; }
    const disp = por ? n1(num(a)) + ' × ' + por.label + ' (' + n1(amount) + ' ' + base + ')' : undefined;
    return { name: food.name, unit: food.unit, ml: food.ml, amount, disp, img: food.img, parts: food.parts, k: food.k, p: food.p, c: food.c, f: food.f };
  }
  return (
    <>
      <Row style={{ alignItems: 'flex-start' }}>
        <Thumb uri={food.img} size={72} />
        <View style={{ flex: 1, gap: 4 }}>
          <Txt small muted>{r0(food.k)} kcal · {macroLine(food)} {per(food)}</Txt>
          {food.parts && food.parts.length > 0 && <Txt small muted>Enthält: {partsLine(food.parts)}</Txt>}
          {food.off && <Txt small muted>Daten von Open Food Facts, von Freiwilligen gepflegt. Vergleich sie kurz mit der Packung.</Txt>}
        </View>
      </Row>
      {food.missing && <Txt small color={t.warn}>Für dieses Produkt sind keine Kalorien hinterlegt.</Txt>}
      {options.length > 1 && <Choice label="Einheit" value={ui} onChange={(v) => { setUi(v); setA(v === 0 && food.unit === 'g' ? '100' : '1'); }} options={options} />}
      <Field label={por ? 'Anzahl ' + por.label : base === 'Portion' ? 'Anzahl Portionen' : 'Menge in ' + (base === 'ml' ? 'ml' : 'Gramm')} keyboardType="decimal-pad" value={a} onChangeText={setA} selectTextOnFocus />
      <Txt><Txt bold>{r0(tot.k)} kcal</Txt> <Txt muted>· {macroLine(tot)}{por ? ' · ' + n1(amount) + ' ' + base : ''}</Txt></Txt>
      {food.off && <Check value={keep} onChange={setKeep} label="In „Meine Mahlzeiten“ speichern" />}
      <ErrText text={err} />
      {to.slot ? (
        <>
          <Btn kind="pri" title={hasBasket ? 'Hinzufügen und alles eintragen' : 'Eintragen'} onPress={() => { const x = part(); if (x) setErr(onDone(x, keep)); }} />
          <Btn title="Hinzufügen und weitere Produkte wählen" onPress={() => { const x = part(); if (x) onMore(x, keep); }} />
        </>
      ) : <Btn kind="pri" title="Zur Mahlzeit hinzufügen" onPress={() => { const x = part(); if (x) onMore(x, keep); }} />}
      <Btn kind="ghost" title="Zurück" onPress={onBack} />
    </>
  );
}

function FoodForm({ edit, close, onCreated }: { edit?: FoodT; close: () => void; onCreated?: (f: FoodBase) => void }) {
  const ed = edit;
  type Kind = 'g' | 'ml' | 'portion';
  const [name, setName] = useState(ed?.name ?? '');
  const [kind, setKind] = useState<Kind>(ed ? (ed.unit === 'portion' ? 'portion' : ed.ml ? 'ml' : 'g') : 'g');
  const [k, setK] = useState(ed ? str(ed.k) : '');
  const [p, setP] = useState(ed ? str(ed.p) : '');
  const [c, setC] = useState(ed ? str(ed.c) : '');
  const [f, setF] = useState(ed ? str(ed.f) : '');
  const first = ed?.portions?.[0];
  const [pl, setPl] = useState(first?.label ?? '');
  const [pg, setPg] = useState(first ? str(first.g) : '');
  const [keep, setKeep] = useState(true);
  const [err, setErr] = useState('');
  function submit() {
    const nm = name.trim();
    if (!nm) { setErr('Gib einen Namen ein.'); return; }
    if (kind !== 'portion' && (pl.trim() || pg.trim()) && !(pl.trim() && num(pg) > 0)) { setErr('Für die eigene Einheit braucht es Name und Menge, zum Beispiel Scheibe und 25.'); return; }
    const food: FoodBase = { name: nm, unit: kind === 'portion' ? 'portion' : 'g', ml: kind === 'ml' || undefined, k: num(k), p: num(p), c: num(c), f: num(f), img: ed?.img,
      portions: kind !== 'portion' && pl.trim() ? [{ label: pl.trim(), g: num(pg) }, ...(ed?.portions?.slice(1) ?? [])] : undefined };
    const F = foods();
    if (ed) { const i = F.items.findIndex((x) => x.id === ed.id); if (i >= 0) F.items[i] = { id: ed.id, ...food }; save('foods'); close(); return; }
    if (!onCreated || keep) { F.items.unshift({ id: uid(), ...food }); save('foods'); }
    if (onCreated) onCreated(food); else close();
  }
  const u = kind === 'ml' ? 'ml' : 'g';
  return (
    <>
      <Field label="Name" value={name} onChangeText={setName} autoCorrect={false} />
      <Choice label="Die Nährwerte gelten" value={kind} onChange={setKind} options={[['g', 'pro 100 g'], ['ml', 'pro 100 ml'], ['portion', 'pro Portion']]} />
      <Row>
        <Field flex label="kcal" keyboardType="decimal-pad" value={k} onChangeText={setK} />
        <Field flex label="Eiweiß g" keyboardType="decimal-pad" value={p} onChangeText={setP} />
      </Row>
      <Row>
        <Field flex label="Kohlenhydrate g" keyboardType="decimal-pad" value={c} onChangeText={setC} />
        <Field flex label="Fett g" keyboardType="decimal-pad" value={f} onChangeText={setF} />
      </Row>
      {kind !== 'portion' && (
        <>
          <Txt small muted>Eigene Einheit, falls sinnvoll, zum Beispiel Scheibe, Stück oder Glas:</Txt>
          <Row>
            <Field flex label="Name der Einheit" value={pl} onChangeText={setPl} placeholder="z. B. Scheibe" autoCorrect={false} />
            <Field flex label={'Menge in ' + u} keyboardType="decimal-pad" value={pg} onChangeText={setPg} placeholder={kind === 'ml' ? '250' : '25'} />
          </Row>
        </>
      )}
      {onCreated && <Check value={keep} onChange={setKeep} label="In „Meine Mahlzeiten“ speichern" />}
      <ErrText text={err} />
      <Row>
        {ed && <Btn kind="danger" title="Löschen" onPress={() => { const F = foods(); F.items = F.items.filter((x) => x.id !== ed.id); save('foods'); close(); }} />}
        <Btn flex kind="ghost" title="Abbrechen" onPress={close} />
        <Btn flex kind="pri" title={onCreated ? 'Weiter' : 'Speichern'} onPress={submit} />
      </Row>
    </>
  );
}

function EntryForm({ cur, id, close }: { cur: string; id: string; close: () => void }) {
  const d = day(cur);
  const m = d.meals.find((x) => x.id === id) as Entry | undefined;
  const [a, setA] = useState(m ? str(m.amount) : '');
  const [err, setErr] = useState('');
  if (!m) return null;
  const tot = etot({ ...m, amount: num(a), disp: undefined });
  return (
    <>
      {m.parts && m.parts.length > 0 && <Txt small muted>Enthält: {partsLine(m.parts)}</Txt>}
      {m.disp ? <Txt small muted>Eingetragen als {m.disp}</Txt> : null}
      <Field label={m.unit === 'g' ? (m.ml ? 'Menge in ml' : 'Menge in Gramm') : 'Anzahl Portionen'} keyboardType="decimal-pad" value={a} onChangeText={setA} selectTextOnFocus />
      <Txt><Txt bold>{r0(tot.k)} kcal</Txt> <Txt muted>· {macroLine(tot)}</Txt></Txt>
      <ErrText text={err} />
      <Row>
        <Btn kind="danger" title="Löschen" onPress={() => { d.meals = d.meals.filter((x) => x.id !== id); saveDay(cur); close(); }} />
        <Btn flex kind="ghost" title="Abbrechen" onPress={close} />
        <Btn flex kind="pri" title="Speichern" onPress={() => {
          if (num(a) <= 0) { setErr('Gib eine Menge ein.'); return; }
          if (num(a) !== m.amount) { m.amount = num(a); m.disp = undefined; }
          saveDay(cur); close();
        }} />
      </Row>
    </>
  );
}

function SlotSave({ cur, slot, close }: { cur: string; slot: string; close: () => void }) {
  const [name, setName] = useState(slotName(slot) + ' vom ' + shortDate(cur));
  return (
    <>
      <Txt small muted>Alle Einträge aus {slotName(slot)} werden zu einer Mahlzeit zusammengefasst. Die Zutaten bleiben darunter aufgelistet.</Txt>
      <Field label="Name" value={name} onChangeText={setName} />
      <Row>
        <Btn flex kind="ghost" title="Abbrechen" onPress={close} />
        <Btn flex kind="pri" title="Speichern" onPress={() => {
          const nm = name.trim(); if (!nm) return;
          const list = day(cur).meals.filter((m) => m.slot === slot);
          const tt = sum(list);
          foods().items.unshift({ id: uid(), name: nm, unit: 'portion', k: r0(tt.k), p: round1(tt.p), c: round1(tt.c), f: round1(tt.f), parts: list.map(toPart) });
          save('foods'); close();
        }} />
      </Row>
    </>
  );
}
