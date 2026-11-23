import React, { useRef, useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { offByBarcode, OffFood } from './off';
import { useT } from './theme';
import { Btn, ErrText, Input, Row, Txt } from './ui';

/** Live-Barcode-Scanner mit Nachschlagen bei Open Food Facts. */
export function Scanner({ onFound, onBack }: { onFound: (f: OffFood) => void; onBack: () => void }) {
  const t = useT();
  const [perm, request] = useCameraPermissions();
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  const [info, setInfo] = useState('');
  const busy = useRef(false);

  async function lookup(raw: string) {
    const c = String(raw || '').replace(/\D/g, '');
    if (busy.current) return;
    if (c.length < 8 || c.length > 14) { setMsg('Eine Barcode-Nummer hat 8 bis 14 Ziffern.'); return; }
    busy.current = true; setMsg(''); setCode(c); setInfo('Suche Produkt ' + c + ' …');
    try {
      const f = await offByBarcode(c);
      setInfo('');
      if (f) onFound(f);
      else setMsg('Produkt ' + c + ' steht nicht in Open Food Facts. Geh zurück und gib die Werte über „Neu eingeben“ von der Packung ein.');
    } catch {
      setInfo(''); setMsg('Open Food Facts ist gerade nicht erreichbar. Prüf deine Internetverbindung.');
    }
    setTimeout(() => { busy.current = false; }, 1500);
  }

  return (
    <>
      {Platform.OS === 'web' ? (
        <Txt small muted>Im Browser gibt es keinen Live-Scanner. Tipp die Nummer unter dem Strichcode ein.</Txt>
      ) : !perm ? (
        <Txt muted>Kamera wird vorbereitet …</Txt>
      ) : perm.granted ? (
        <View style={{ height: 240, borderRadius: 16, overflow: 'hidden', backgroundColor: '#000' }}>
          <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }} onBarcodeScanned={(r) => lookup(r.data)} />
          <View pointerEvents="none" style={{ position: 'absolute', left: 24, right: 24, top: '50%', height: 2, backgroundColor: t.accent }} />
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <Txt>Zum Scannen braucht die App die Kamera. Bilder werden nicht gespeichert.</Txt>
          {perm.canAskAgain ? <Btn kind="pri" title="Kamera erlauben" onPress={() => { request(); }} /> : <Btn title="Einstellungen öffnen" onPress={() => { Linking.openSettings(); }} />}
        </View>
      )}
      <Txt small muted>Halte den Strichcode ruhig vor die Kamera. Oder tipp die Nummer ein:</Txt>
      <Row>
        <Input style={{ flex: 1 }} accessibilityLabel="Barcode-Nummer" keyboardType="number-pad" value={code} onChangeText={setCode} placeholder="z. B. 4000417025005" onSubmitEditing={() => lookup(code)} />
        <Btn title="Suchen" onPress={() => lookup(code)} />
      </Row>
      {info ? <Txt small>{info}</Txt> : null}
      <ErrText text={msg} />
      <Txt small muted>Produktdaten: Open Food Facts (ODbL)</Txt>
      <Btn kind="ghost" title="Zurück" onPress={onBack} />
    </>
  );
}
