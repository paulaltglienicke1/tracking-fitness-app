import React, { useEffect, useState } from 'react';
import { Image, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleProp, Text, TextInput, TextInputProps, TextStyle, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from './theme';

type Kids = { children?: React.ReactNode };

export function Txt({ children, muted, small, bold, color, style, numberOfLines }: Kids & { muted?: boolean; small?: boolean; bold?: boolean; color?: string; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  const t = useT();
  return <Text numberOfLines={numberOfLines} style={[{ color: color ?? (muted ? t.muted : t.ink), fontSize: small ? 13 : 16, lineHeight: small ? 18 : 22, fontWeight: bold ? '700' : '400' }, style]}>{children}</Text>;
}
export function H2({ children }: Kids) {
  const t = useT();
  return <Text accessibilityRole="header" style={{ color: t.ink, fontSize: 18, fontWeight: '700' }}>{children}</Text>;
}
export function Card({ children, style }: Kids & { style?: StyleProp<ViewStyle> }) {
  const t = useT();
  return <View style={[{ backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: 18, padding: 16, gap: 12 }, style]}>{children}</View>;
}
export function Row({ children, between, style }: Kids & { between?: boolean; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10, justifyContent: between ? 'space-between' : 'flex-start' }, style]}>{children}</View>;
}
export function Btn({ title, onPress, kind, small, flex, disabled }: { title: string; onPress: () => void; kind?: 'pri' | 'ghost' | 'danger'; small?: boolean; flex?: boolean; disabled?: boolean }) {
  const t = useT();
  const pri = kind === 'pri';
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={({ pressed }) => ({
        flex: flex ? 1 : undefined, minHeight: small ? 38 : 46, paddingHorizontal: small ? 12 : 16, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
        backgroundColor: pri ? t.accent : kind === 'ghost' ? 'transparent' : t.surface, borderWidth: 1, borderColor: pri ? t.accent : t.line, opacity: disabled ? 0.5 : pressed ? 0.7 : 1,
      })}>
      <Text style={{ color: pri ? t.accentInk : kind === 'danger' ? t.warn : t.ink, fontWeight: '700', fontSize: small ? 14 : 16 }}>{title}</Text>
    </Pressable>
  );
}
export function Seg<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  const t = useT();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: t.sunk, borderColor: t.line, borderWidth: 1, borderRadius: 12, padding: 3, gap: 3 }}>
      {options.map(([v, label]) => (
        <Pressable key={v} accessibilityRole="button" accessibilityState={{ selected: v === value }} onPress={() => onChange(v)}
          style={{ flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center', backgroundColor: v === value ? t.surface : 'transparent' }}>
          <Text style={{ fontWeight: '700', color: v === value ? t.ink : t.muted }}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}
/** Auswahl aus wenigen festen Werten, ersetzt ein Dropdown. */
export function Choice<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  const t = useT();
  return (
    <View style={{ gap: 6 }}>
      <Txt small muted bold>{label}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {options.map(([v, l]) => {
          const on = v === value;
          return (
            <Pressable key={String(v)} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(v)}
              style={{ paddingHorizontal: 12, minHeight: 40, justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: on ? t.accent : t.line, backgroundColor: on ? t.accentSoft : t.sunk }}>
              <Text style={{ color: on ? t.accent : t.ink, fontWeight: on ? '700' : '500' }}>{l}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
export function Input(props: TextInputProps) {
  const t = useT();
  return <TextInput placeholderTextColor={t.muted} {...props} style={[{ backgroundColor: t.sunk, borderColor: t.line, borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 10, minHeight: 46, minWidth: 0, color: t.ink, fontSize: 16 }, props.style]} />;
}
export function Field({ label, flex, ...rest }: TextInputProps & { label: string; flex?: boolean }) {
  return (
    <View style={{ gap: 4, flex: flex ? 1 : undefined }}>
      <Txt small muted bold>{label}</Txt>
      <Input accessibilityLabel={label} {...rest} />
    </View>
  );
}
export function Bar({ value, max, color }: { value: number; max: number; color: string }) {
  const t = useT();
  const w = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <View style={{ height: 8, backgroundColor: t.line, borderRadius: 99, overflow: 'hidden' }}>
      <View style={{ width: `${w}%`, height: '100%', backgroundColor: color, borderRadius: 99 }} />
    </View>
  );
}
export function Item({ title, sub, sub2, right, onPress, first, left }: { title: string; sub?: string; sub2?: string; right?: React.ReactNode; onPress?: () => void; first?: boolean; left?: React.ReactNode }) {
  const t = useT();
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} onPress={onPress} disabled={!onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: first ? 0 : 1, borderTopColor: t.line, opacity: pressed ? 0.6 : 1 })}>
      {left}
      <View style={{ flex: 1 }}>
        <Txt>{title}</Txt>
        {sub ? <Txt small muted>{sub}</Txt> : null}
        {sub2 ? <Txt small muted>{sub2}</Txt> : null}
      </View>
      {right}
    </Pressable>
  );
}
export function Pill({ text }: { text: string }) {
  const t = useT();
  return <View style={{ backgroundColor: t.accentSoft, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 }}><Text style={{ color: t.accent, fontWeight: '800', fontSize: 13 }}>{text}</Text></View>;
}
export function ErrText({ text }: { text: string }) {
  const t = useT();
  return text ? <Txt small color={t.warn}>{text}</Txt> : null;
}
/** Bottom-Sheet für alle Eingaben. */
export function Sheet({ visible, onClose, title, children }: Kids & { visible: boolean; onClose: () => void; title: string }) {
  const t = useT();
  const ins = useSafeAreaInsets();
  // Android: Die App läuft randlos, das System schiebt das Fenster bei offener Tastatur nicht hoch.
  // Deshalb die Tastaturhöhe selbst messen und das Blatt um genau diese Höhe anheben.
  const [kb, setKb] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const a = Keyboard.addListener('keyboardDidShow', (e) => setKb(e.endCoordinates.height));
    const b = Keyboard.addListener('keyboardDidHide', () => setKb(0));
    return () => { a.remove(); b.remove(); };
  }, []);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end', paddingBottom: kb }}>
        <Pressable accessibilityLabel="Schließen" onPress={onClose} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)' }} />
        <View style={{ backgroundColor: t.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '88%', width: '100%', maxWidth: 560, alignSelf: 'center' }}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 16 + ins.bottom, gap: 12 }}>
            <Text accessibilityRole="header" style={{ color: t.ink, fontSize: 20, fontWeight: '700' }}>{title}</Text>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
/** Kleines Produktbild, falls vorhanden. */
export function Thumb({ uri, size = 40 }: { uri?: string; size?: number }) {
  if (!uri) return null;
  return <Image source={{ uri }} accessibilityIgnoresInvertColors style={{ width: size, height: size, borderRadius: 8, backgroundColor: '#ffffff' }} resizeMode="contain" />;
}
