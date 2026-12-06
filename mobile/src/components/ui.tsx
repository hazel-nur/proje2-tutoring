import NetInfo from '@react-native-community/netinfo';
import { ReactNode, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const renk = {
  birincil: '#4f46e5',
  birincilAcik: '#eef2ff',
  yazi: '#0f172a',
  soluk: '#64748b',
  cizgi: '#e2e8f0',
  zemin: '#f8fafc',
  beyaz: '#ffffff',
  hata: '#e11d48',
  basari: '#059669',
  uyari: '#d97706',
};

// Çevrimdışıyken üstte uyarı çıkar (veriler önbellekten gelir)
export function OfflineBanner() {
  const [cevrimdisi, setCevrimdisi] = useState(false);
  useEffect(
    () => NetInfo.addEventListener((s) => setCevrimdisi(s.isConnected === false || s.isInternetReachable === false)),
    [],
  );
  if (!cevrimdisi) return null;
  return (
    <View style={s.offline}>
      <Text style={s.offlineText}>Çevrimdışısınız: son kaydedilen veriler gösteriliyor</Text>
    </View>
  );
}

export function Screen({
  children,
  onRefresh,
  refreshing,
  padded = true,
}: {
  children: ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
  padded?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: renk.zemin, paddingTop: insets.top }}>
      <OfflineBanner />
      <ScrollView
        contentContainerStyle={[padded && { padding: 16 }, { paddingBottom: 32 }]}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}
      >
        {children}
      </ScrollView>
    </View>
  );
}

export function Title({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={s.title}>{children}</Text>
      {sub ? <Text style={s.sub}>{sub}</Text> : null}
    </View>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <Text style={s.section}>{children}</Text>;
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  small,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'ghost' | 'danger' | 'success';
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
}) {
  const bg = { primary: renk.birincil, ghost: renk.beyaz, danger: renk.hata, success: renk.basari }[variant];
  const color = variant === 'ghost' ? renk.yazi : '#fff';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        s.btn,
        small && { paddingVertical: 7, paddingHorizontal: 12 },
        { backgroundColor: bg, opacity: disabled || loading ? 0.5 : pressed ? 0.85 : 1 },
        variant === 'ghost' && { borderWidth: 1, borderColor: renk.cizgi },
      ]}
    >
      {loading ? <ActivityIndicator color={color} /> : <Text style={[s.btnText, { color }, small && { fontSize: 13 }]}>{title}</Text>}
    </Pressable>
  );
}

export function Field({ label, ...props }: { label: string } & TextInputProps) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor="#94a3b8" style={s.input} autoCapitalize="none" {...props} />
    </View>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, active && { backgroundColor: renk.birincil, borderColor: renk.birincil }]}>
      <Text style={{ color: active ? '#fff' : renk.yazi, fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

const BADGE: Record<string, [string, string]> = {
  green: ['#d1fae5', '#047857'],
  amber: ['#fef3c7', '#b45309'],
  red: ['#ffe4e6', '#be123c'],
  blue: ['#e0f2fe', '#0369a1'],
  gray: ['#f1f5f9', '#475569'],
};

export function Badge({ label, color = 'gray' }: { label: string; color?: keyof typeof BADGE }) {
  const [bg, fg] = BADGE[color];
  return (
    <View style={{ backgroundColor: bg, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, alignSelf: 'flex-start' }}>
      <Text style={{ color: fg, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

export const durumRenk = (d: string): keyof typeof BADGE =>
  ({ pending: 'amber', confirmed: 'blue', completed: 'green', cancelled: 'gray', paid: 'green', failed: 'red', refunded: 'gray' })[d] as keyof typeof BADGE ?? 'gray';

export function ErrorText({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return <Text style={s.error}>{children}</Text>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <Text style={s.empty}>{children}</Text>;
}

export function Loading() {
  return <ActivityIndicator style={{ marginVertical: 24 }} color={renk.birincil} />;
}

export function Row({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }, style]}>{children}</View>;
}

export const yildiz = (n: number | null) => (n ? `★ ${n}` : 'Henüz puan yok');

const s = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '700', color: renk.yazi },
  sub: { marginTop: 2, color: renk.soluk, fontSize: 14 },
  section: { fontSize: 16, fontWeight: '700', color: renk.yazi, marginTop: 20, marginBottom: 8 },
  card: { backgroundColor: renk.beyaz, borderRadius: 12, borderWidth: 1, borderColor: renk.cizgi, padding: 14, marginBottom: 10 },
  btn: { borderRadius: 10, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontWeight: '600', fontSize: 15 },
  label: { fontSize: 13, color: renk.soluk, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: renk.cizgi, backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: renk.yazi },
  chip: { borderWidth: 1, borderColor: renk.cizgi, backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  error: { color: renk.hata, marginVertical: 8, fontSize: 14 },
  empty: { color: renk.soluk, textAlign: 'center', marginVertical: 24 },
  offline: { backgroundColor: '#fef3c7', paddingVertical: 6, paddingHorizontal: 12 },
  offlineText: { color: '#92400e', fontSize: 12, textAlign: 'center' },
});

export interface Kolon<T> {
  baslik: string;
  goster: (satir: T) => ReactNode;
  genislik?: number;
}

// Çift görünüm: geniş ekranda (tablet) tablo, dar ekranda (telefon) kart.
// "Tablo / Kart" düğmesiyle elle değiştirilebilir. Kart görünümü `kart` ile özelleştirilir.
export function DataView<T>({
  satirlar,
  anahtar,
  kolonlar,
  kart,
  aksiyon,
  onPress,
}: {
  satirlar: T[];
  anahtar: (satir: T) => string;
  kolonlar: Kolon<T>[];
  kart: (satir: T) => ReactNode;
  aksiyon?: (satir: T) => ReactNode;
  onPress?: (satir: T) => void;
}) {
  const { width } = useWindowDimensions();
  const [secim, setSecim] = useState<'auto' | 'tablo' | 'kart'>('auto');
  const gorunen = secim === 'auto' ? (width >= 768 ? 'tablo' : 'kart') : secim;
  const icerik = (v: ReactNode) =>
    typeof v === 'string' || typeof v === 'number' ? <Text style={{ color: renk.yazi }}>{v}</Text> : v;

  return (
    <View testID="veri-gorunumu">
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 8 }}>
        <Chip label="Tablo" active={gorunen === 'tablo'} onPress={() => setSecim('tablo')} />
        <Chip label="Kart" active={gorunen === 'kart'} onPress={() => setSecim('kart')} />
      </View>
      {gorunen === 'kart' ? (
        satirlar.map((r) => (
          <Pressable key={anahtar(r)} disabled={!onPress} onPress={() => onPress?.(r)}>
            {kart(r)}
          </Pressable>
        ))
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator>
          <View style={{ borderWidth: 1, borderColor: renk.cizgi, borderRadius: 12, backgroundColor: renk.beyaz, overflow: 'hidden' }}>
            <View style={{ flexDirection: 'row', backgroundColor: renk.zemin, borderBottomWidth: 1, borderBottomColor: renk.cizgi }}>
              {kolonlar.map((k) => (
                <Text key={k.baslik} style={{ width: k.genislik ?? 140, padding: 10, fontSize: 12, fontWeight: '700', color: renk.soluk }}>
                  {k.baslik.toUpperCase()}
                </Text>
              ))}
              {aksiyon && <Text style={{ width: 200, padding: 10 }} />}
            </View>
            {satirlar.map((r) => (
              <Pressable
                key={anahtar(r)}
                disabled={!onPress}
                onPress={() => onPress?.(r)}
                style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: renk.cizgi }}
              >
                {kolonlar.map((k) => (
                  <View key={k.baslik} style={{ width: k.genislik ?? 140, padding: 10 }}>
                    {icerik(k.goster(r))}
                  </View>
                ))}
                {aksiyon && <View style={{ width: 200, padding: 10, flexDirection: 'row', gap: 6 }}>{aksiyon(r)}</View>}
              </Pressable>
            ))}
          </View>
        </ScrollView>
      )}
    </View>
  );
}
