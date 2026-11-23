import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { BarcodeFormat, BinaryBitmap, DecodeHintType, HTMLCanvasElementLuminanceSource, HybridBinarizer, MultiFormatReader } from '@zxing/library';
import { offByBarcode, OffFood } from './off';
import { useT } from './theme';
import { Btn, ErrText, Input, Row, Txt } from './ui';

/** Web-Version des Scanners: Kamera über den Browser, Erkennung mit BarcodeDetector oder ZXing. */
export function Scanner({ onFound, onBack }: { onFound: (f: OffFood) => void; onBack: () => void }) {
  const t = useT();
  const video = useRef<HTMLVideoElement | null>(null);
  const [cam, setCam] = useState<'start' | 'on' | 'denied' | 'none'>('start');
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  const [info, setInfo] = useState('');
  const busy = useRef(false);
  const lookupRef = useRef<(raw: string) => void>(() => {});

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
  lookupRef.current = lookup;

  useEffect(() => {
    let stream: MediaStream | null = null, timer: ReturnType<typeof setInterval> | null = null, reader: MultiFormatReader | null = null, dead = false;
    (async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { setCam('none'); return; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
      } catch (e: any) {
        setCam(e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'denied' : 'none');
        return;
      }
      const v = video.current;
      if (dead || !v) { stream.getTracks().forEach((x) => x.stop()); return; }
      setCam('on');
      const BD = (window as any).BarcodeDetector;
      let native: any = null;
      if (BD) { try { native = new BD({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] }); } catch { native = null; } }
      v.srcObject = stream;
      try { await v.play(); } catch {}
      const canvas = document.createElement('canvas');
      if (!native) {
        const hints = new Map();
        hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E]);
        hints.set(DecodeHintType.TRY_HARDER, true);
        reader = new MultiFormatReader();
        reader.setHints(hints);
      }
      timer = setInterval(async () => {
        if (busy.current || v.readyState < 2 || !v.videoWidth) return;
        try {
          if (native) { const r = await native.detect(v); if (r && r.length) lookupRef.current(r[0].rawValue); }
          else if (reader) {
            // Bild der Kamera auf eine Zeichenfläche kopieren (max. 1000 px breit) und dort den Strichcode suchen
            const sc = Math.min(1, 1000 / v.videoWidth);
            canvas.width = Math.round(v.videoWidth * sc); canvas.height = Math.round(v.videoHeight * sc);
            canvas.getContext('2d', { willReadFrequently: true })!.drawImage(v, 0, 0, canvas.width, canvas.height);
            const bmp = new BinaryBitmap(new HybridBinarizer(new HTMLCanvasElementLuminanceSource(canvas)));
            lookupRef.current(reader.decodeWithState(bmp).getText());
          }
        } catch {} // kein Barcode im Bild: nächster Versuch
      }, 250);
    })();
    return () => {
      dead = true;
      if (timer) clearInterval(timer);
      if (stream) stream.getTracks().forEach((x) => x.stop());
    };
  }, []);

  return (
    <>
      {cam === 'denied' && <Txt color={t.warn}>Die Kamera ist für diese Seite gesperrt. Erlaube sie in den Website-Einstellungen deines Browsers und öffne den Scanner noch einmal.</Txt>}
      {cam === 'none' && <Txt muted>Auf diesem Gerät ist keine Kamera verfügbar. Tipp die Nummer unter dem Strichcode ein.</Txt>}
      {(cam === 'start' || cam === 'on') && (
        <View style={{ height: 240, borderRadius: 16, overflow: 'hidden', backgroundColor: '#000' }}>
          {React.createElement('video', { ref: video, playsInline: true, muted: true, autoPlay: true, style: { width: '100%', height: '100%', objectFit: 'cover' } })}
          <View pointerEvents="none" style={{ position: 'absolute', left: 24, right: 24, top: '50%', height: 2, backgroundColor: t.accent }} />
        </View>
      )}
      <Txt small muted>Halte den Strichcode ruhig und gut beleuchtet vor die Kamera. Oder tipp die Nummer ein:</Txt>
      <Row>
        <Input style={{ flex: 1 }} accessibilityLabel="Barcode-Nummer" inputMode="numeric" value={code} onChangeText={setCode} placeholder="z. B. 4000417025005" onSubmitEditing={() => lookup(code)} />
        <Btn title="Suchen" onPress={() => lookup(code)} />
      </Row>
      {info ? <Txt small>{info}</Txt> : null}
      <ErrText text={msg} />
      <Txt small muted>Produktdaten: Open Food Facts (ODbL)</Txt>
      <Btn kind="ghost" title="Zurück" onPress={onBack} />
    </>
  );
}
