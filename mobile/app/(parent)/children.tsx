import { useState } from 'react';
import { Alert, Text } from 'react-native';
import { api } from '@/lib/api';
import { useAction, useGet } from '@/lib/hooks';
import type { StudentProfile } from '@/lib/types';
import { Button, Card, Empty, ErrorText, Field, Loading, Screen, SectionTitle, Title, renk } from '@/components/ui';

// VELİ: çocuğu veli kodu ile bağla / bağlı çocukları gör
export default function ParentChildren() {
  const q = useGet<StudentProfile[]>(['children'], '/student-profiles/children');
  const [kod, setKod] = useState('');
  const { hata, yukleniyor, calistir } = useAction([['children'], ['bookings'], ['student-packages'], ['payments']]);

  async function bagla() {
    const ok = await calistir(() => api.post('/student-profiles/link-child', { veliKodu: kod.trim() }));
    if (ok) {
      setKod('');
      Alert.alert('Bağlandı', 'Çocuğun hesabına bağlandın.');
    }
  }

  function ayir(c: StudentProfile) {
    Alert.alert('Bağı kaldır', `${c.user.ad} ile bağlantı kaldırılsın mı?`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Kaldır', style: 'destructive', onPress: () => calistir(() => api.patch(`/student-profiles/${c.id}/unlink`, {})) },
    ]);
  }

  return (
    <Screen onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
      <Title sub="Bağlı öğrenciler">Çocuklarım</Title>
      {q.isLoading && <Loading />}
      {q.data?.length === 0 && <Empty>Henüz bağlı öğrenci yok. Öğrencinin "Veli kodu" ile bağlan.</Empty>}
      {q.data?.map((c) => (
        <Card key={c.id}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: renk.yazi }}>{c.user.ad}</Text>
          <Text style={{ color: renk.soluk, marginVertical: 4 }}>
            {[c.sinif, c.okul].filter(Boolean).join(' · ') || 'Sınıf/okul girilmemiş'}
          </Text>
          <Button small variant="ghost" title="Bağı kaldır" onPress={() => ayir(c)} />
        </Card>
      ))}
      <SectionTitle>Çocuk ekle</SectionTitle>
      <Card>
        <Field label="Veli kodu (öğrenci profilinde yazar)" value={kod} onChangeText={(t) => setKod(t.toUpperCase())} autoCapitalize="characters" placeholder="A1B2C3D4" />
        <ErrorText>{hata}</ErrorText>
        <Button title="Bağla" onPress={bagla} loading={yukleniyor} disabled={kod.trim().length < 4} />
      </Card>
    </Screen>
  );
}
