import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { useT } from './theme';
import { Txt } from './ui';

export type Pt = { label: string; v: number | null };

/**
 * Ein Diagramm mit einer Datenreihe: Linie (Verlauf) oder Balken (Tageswerte), optional mit Ziel-Linie.
 * Antippen einer Stelle zeigt Datum und Wert über dem Diagramm.
 */
export function Chart({ kind, data, goal, goalLabel, fmt, summary }: { kind: 'line' | 'bar'; data: Pt[]; goal?: number; goalLabel?: string; fmt: (v: number) => string; summary: string }) {
  const t = useT();
  const [w, setW] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const H = 170, L = 44, R = 14, T = 12, B = 22;
  const vals = data.map((d) => d.v).filter((v): v is number => v != null);
  const n = data.length;
  let lo = 0, hi = 1;
  if (vals.length) {
    const mx = Math.max(...vals, goal ?? -Infinity), mn = Math.min(...vals, goal ?? Infinity);
    if (kind === 'bar') { lo = 0; hi = mx * 1.1 || 1; }
    else { const pad = Math.max((mx - mn) * 0.15, mx * 0.01, 0.5); lo = mn - pad; hi = mx + pad; }
  }
  // Runde Achsenwerte: Schrittweite 1, 2, 2,5 oder 5 mal Zehnerpotenz
  const raw = (hi - lo) / 3 || 1, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((st) => st >= raw) || raw;
  lo = Math.floor(lo / step + 1e-9) * step; hi = Math.ceil(hi / step - 1e-9) * step;
  if (hi <= lo) hi = lo + step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + step / 1000; v += step) ticks.push(Math.round(v * 1000) / 1000);
  const pw = Math.max(1, w - L - R), ph = H - T - B;
  const slot = pw / Math.max(1, n);
  const x = (i: number) => L + slot * (i + 0.5);
  const y = (v: number) => T + ph - ((v - lo) / (hi - lo || 1)) * ph;
  const pts = data.map((d, i) => (d.v == null ? null : { i, v: d.v })).filter((p): p is { i: number; v: number } => !!p);
  const last = pts[pts.length - 1];
  const path = pts.map((p, k) => (k ? 'L' : 'M') + x(p.i).toFixed(1) + ' ' + y(p.v).toFixed(1)).join(' ');
  const bw = Math.max(2, Math.min(16, slot - 2));
  const xl = n > 2 ? [0, Math.floor((n - 1) / 2), n - 1] : n === 2 ? [0, 1] : n === 1 ? [0] : [];
  const s = sel != null && data[sel] ? data[sel] : null;

  return (
    <View style={{ gap: 4 }}>
      <Txt small muted>{s ? s.label + ': ' + (s.v == null ? 'kein Eintrag' : fmt(s.v)) : summary}</Txt>
      <View style={{ height: H }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {w > 0 && (
          <Svg width={w} height={H}>
            {ticks.map((tv, k) => (
              <React.Fragment key={k}>
                <Line x1={L} x2={w - R} y1={y(tv)} y2={y(tv)} stroke={t.line} strokeWidth={1} />
                <SvgText x={L - 6} y={y(tv) + 4} fontSize={11} fontFamily="system-ui, -apple-system, Roboto, Arial, sans-serif" fill={t.muted} textAnchor="end">{fmt(tv).replace(/ [^\d ]+$/, '')}</SvgText>
              </React.Fragment>
            ))}
            {xl.map((i) => <SvgText key={i} x={x(i)} y={H - 6} fontSize={11} fontFamily="system-ui, -apple-system, Roboto, Arial, sans-serif" fill={t.muted} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}>{data[i].label}</SvgText>)}
            {sel != null && <Line x1={x(sel)} x2={x(sel)} y1={T} y2={T + ph} stroke={t.muted} strokeWidth={1} />}
            {kind === 'bar' && pts.map((p) => {
              const h = Math.max(1, T + ph - y(p.v));
              return <Rect key={p.i} x={x(p.i) - bw / 2} y={T + ph - h} width={bw} height={h} rx={Math.min(4, bw / 2, h / 2)} fill={t.accent} opacity={sel == null || sel === p.i ? 1 : 0.45} />;
            })}
            {goal != null && vals.length > 0 && <Line x1={L} x2={w - R} y1={y(goal)} y2={y(goal)} stroke={t.ink} strokeWidth={1.5} strokeDasharray="5 4" />}
            {kind === 'line' && pts.length > 1 && <Path d={path} stroke={t.accent} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />}
            {kind === 'line' && pts.length > 0 && pts.length <= 20 && pts.map((p) => <Circle key={p.i} cx={x(p.i)} cy={y(p.v)} r={2.5} fill={t.accent} />)}
            {kind === 'line' && last && <Circle cx={x(last.i)} cy={y(last.v)} r={5} fill={t.accent} stroke={t.surface} strokeWidth={2} />}
            {kind === 'line' && sel != null && data[sel].v != null && <Circle cx={x(sel)} cy={y(data[sel].v as number)} r={5} fill={t.accent} stroke={t.surface} strokeWidth={2} />}
          </Svg>
        )}
        {w > 0 && (
          <View style={{ position: 'absolute', left: L, right: R, top: 0, bottom: 0, flexDirection: 'row' }}>
            {data.map((d, i) => <Pressable key={i} accessibilityLabel={d.label + ': ' + (d.v == null ? 'kein Eintrag' : fmt(d.v))} style={{ flex: 1 }} onPress={() => setSel(sel === i ? null : i)} />)}
          </View>
        )}
      </View>
      {goal != null && vals.length > 0 && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 18, borderTopWidth: 2, borderStyle: 'dashed', borderColor: t.ink }} />
          <Txt small muted>{(goalLabel ?? 'Ziel') + ' ' + fmt(goal)}</Txt>
        </View>
      )}
    </View>
  );
}
