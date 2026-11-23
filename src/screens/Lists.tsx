import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { uid } from '../calc';
import { lists, save } from '../store';
import { useT } from '../theme';
import { Btn, Card, Field, Input, Item, Row, Seg, Sheet, Txt } from '../ui';

type Note = { id: string; title: string; text: string };

export function Lists() {
  const t = useT();
  const [sub, setSub] = useState<'shop' | 'notes'>('shop');
  const [text, setText] = useState('');
  const [note, setNote] = useState<(Note & { isNew?: boolean }) | null>(null);
  const L = lists();
  const add = () => { const v = text.trim(); if (!v) return; L.shop.unshift({ id: uid(), t: v, done: false }); save('lists'); setText(''); };
  const sorted = L.shop.slice().sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0));

  return (
    <>
      <Seg value={sub} onChange={setSub} options={[['shop', 'Einkaufsliste'], ['notes', 'Notizen']]} />
      {sub === 'shop' ? (
        <>
          <Row>
            <Input style={{ flex: 1 }} accessibilityLabel="Neuer Artikel" value={text} onChangeText={setText} placeholder="z. B. Magerquark, 2 Becher" onSubmitEditing={add} submitBehavior="submit" returnKeyType="done" />
            <Btn kind="pri" title="Dazu" onPress={add} />
          </Row>
          <Card>
            {!L.shop.length ? <Txt muted>Die Liste ist leer.</Txt> : (
              <View>{sorted.map((i, n) => (
                <Item key={i.id} first={n === 0} title={i.t} onPress={() => { i.done = !i.done; save('lists'); }}
                  left={<View style={{ width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: i.done ? t.good : t.line, backgroundColor: i.done ? t.good : t.surface, alignItems: 'center', justifyContent: 'center' }}>{i.done && <Text style={{ color: '#fff', fontWeight: '800' }}>✓</Text>}</View>}
                  right={i.done ? <Txt small muted>erledigt</Txt> : undefined} />
              ))}</View>
            )}
          </Card>
          {L.shop.some((i) => i.done) && <Btn kind="danger" title="Erledigte löschen" onPress={() => { L.shop = L.shop.filter((i) => !i.done); save('lists'); }} />}
        </>
      ) : (
        <>
          <Btn kind="pri" title="Neue Notiz" onPress={() => setNote({ id: uid(), title: '', text: '', isNew: true })} />
          {!L.notes.length && <Card><Txt muted>Noch keine Notizen. Gut für Rezeptideen, Körpermaße oder Trainingsgedanken.</Txt></Card>}
          {L.notes.map((n) => (
            <Pressable key={n.id} accessibilityRole="button" onPress={() => setNote({ ...n })}>
              <Card><Txt bold>{n.title || 'Ohne Titel'}</Txt>{n.text ? <Txt small muted numberOfLines={4}>{n.text}</Txt> : null}</Card>
            </Pressable>
          ))}
        </>
      )}
      <Sheet visible={!!note} onClose={() => setNote(null)} title={note?.isNew ? 'Neue Notiz' : 'Notiz'}>
        {note && (
          <>
            <Field label="Titel" value={note.title} onChangeText={(v) => setNote({ ...note, title: v })} />
            <Field label="Text" value={note.text} onChangeText={(v) => setNote({ ...note, text: v })} multiline style={{ minHeight: 140, textAlignVertical: 'top' }} />
            <Row>
              {!note.isNew && <Btn kind="danger" title="Löschen" onPress={() => { L.notes = L.notes.filter((x) => x.id !== note.id); save('lists'); setNote(null); }} />}
              <Btn flex kind="ghost" title="Abbrechen" onPress={() => setNote(null)} />
              <Btn flex kind="pri" title="Speichern" onPress={() => {
                const o = { id: note.id, title: note.title.trim(), text: note.text };
                if (o.title || o.text.trim()) { const i = L.notes.findIndex((x) => x.id === o.id); if (i >= 0) L.notes[i] = o; else L.notes.unshift(o); save('lists'); }
                setNote(null);
              }} />
            </Row>
          </>
        )}
      </Sheet>
    </>
  );
}
