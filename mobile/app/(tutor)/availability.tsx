import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { api } from '@/lib/api';
import { useAction, useGet } from '@/lib/hooks';
import { gun, saat } from '@/lib/format';
import type { Availability } from '@/lib/types';
import { Button, Card, Chip, Empty, ErrorText, Field, Loading, Row, Screen, SectionTitle, Title, renk } from '@/components/ui';

function gunSecenekleri() {
  return Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i + 1);
    return { iso: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, etiket: d.toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short' }) };
  });
}

// EĞİTMEN: müsaitlik ekle / sil. Çakışan aralık sunucuda 409 ile reddedilir.
export default function TutorAvailability() {
  const q = useGet<Availability[]>(['availability', 'mine'], '/availabilities/mine');
  const gunler = gunSecenekleri();
  const [gunIso, setGunIso] = useState(gunler[0].iso);
  const [bas, setBas] = useState('10:00');
  const [bit, setBit] = useState('13:00');
  const { hata, yukleniyor, calistir } = useAction([['availability', 'mine']]);

  const gecerli = /^\d{2}:\d{2}$/.test(bas) && /^\d{2}:\d{2}$/.test(bit);

  async function ekle() {
    // Yerel saat → ISO (UTC)
    const baslangic = new Date(`${gunIso}T${bas}:00`).toISOString();
    const bitis = new Date(`${gunIso}T${bit}:00`).toISOString();
    await calistir(() => api.post('/availabilities', { baslangic, bitis }));
  }

  function sil(a: Availability) {
    Alert.alert('Müsaitlik sil', 'Bu aralık silinsin mi?', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => calistir(() => api.delete(`/availabilities/${a.id}`)) },
    ]);
  }

  return (
    <Screen onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
      <Title sub="Öğrencilerin randevu alabileceği saatler">Müsaitlik</Title>
      <Card>
        <Text style={{ color: renk.soluk, marginBottom: 6 }}>Gün</Text>
        <Row style={{ marginBottom: 12 }}>
          {gunler.map((g) => (
            <Chip key={g.iso} label={g.etiket} active={gunIso === g.iso} onPress={() => setGunIso(g.iso)} />
          ))}
        </Row>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Field label="Başlangıç (SS:DD)" value={bas} onChangeText={setBas} keyboardType="numbers-and-punctuation" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Bitiş (SS:DD)" value={bit} onChangeText={setBit} keyboardType="numbers-and-punctuation" />
          </View>
        </View>
        <ErrorText>{hata}</ErrorText>
        <Button title="Müsaitlik ekle" onPress={ekle} loading={yukleniyor} disabled={!gecerli} />
      </Card>

      <SectionTitle>Eklediklerim</SectionTitle>
      {q.isLoading && <Loading />}
      {q.data?.length === 0 && <Empty>Henüz müsaitlik eklemedin.</Empty>}
      {q.data?.map((a) => (
        <Card key={a.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <View>
              <Text style={{ fontWeight: '700', color: renk.yazi }}>{gun(a.baslangic)}</Text>
              <Text style={{ color: renk.soluk }}>
                {saat(a.baslangic)} – {saat(a.bitis)}
                {a.doluAraliklar?.length ? `  ·  ${a.doluAraliklar.length} randevu` : ''}
              </Text>
            </View>
            <Button small variant="ghost" title="Sil" onPress={() => sil(a)} />
          </Row>
        </Card>
      ))}
    </Screen>
  );
}
