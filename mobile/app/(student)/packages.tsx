import { useState } from 'react';
import { Text } from 'react-native';
import { api } from '@/lib/api';
import { useAction, useGet } from '@/lib/hooks';
import { ODEME_AD, para } from '@/lib/format';
import type { PackageItem, StudentPackage } from '@/lib/types';
import { Badge, Button, Card, Empty, ErrorText, Field, Loading, Row, Screen, SectionTitle, Title, renk } from '@/components/ui';

// ÖĞRENCİ: paketlerim (kalan ders), paket satın al + (simülasyon) ödeme
export default function StudentPackages() {
  const mine = useGet<StudentPackage[]>(['student-packages'], '/student-packages');
  const katalog = useGet<PackageItem[]>(['packages'], '/packages');
  const [kart, setKart] = useState('4242424242424242');
  const { hata, calistir, yukleniyor } = useAction([['student-packages'], ['payments']]);

  const satinAl = (p: PackageItem) => calistir(() => api.post(`/packages/${p.id}/purchase`, {}));
  const ode = (sp: StudentPackage) => calistir(() => api.post('/payments', { studentPackageId: sp.id, kartNo: kart }));

  return (
    <Screen onRefresh={() => mine.refetch()} refreshing={mine.isRefetching}>
      <Title sub="Kalan ders hakların">Paketlerim</Title>
      <ErrorText>{hata}</ErrorText>
      {mine.isLoading && <Loading />}
      {mine.data?.length === 0 && <Empty>Henüz paketin yok.</Empty>}
      {mine.data?.map((sp) => (
        <Card key={sp.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: renk.yazi }}>{sp.package.ad}</Text>
            <Badge label={sp.aktif ? 'Aktif' : 'Ödeme bekliyor'} color={sp.aktif ? 'green' : 'amber'} />
          </Row>
          <Text style={{ fontSize: 28, fontWeight: '800', color: renk.birincil, marginVertical: 6 }}>
            {sp.kalanDers} <Text style={{ fontSize: 14, color: renk.soluk, fontWeight: '400' }}>/ {sp.toplamDers} ders kaldı</Text>
          </Text>
          {!sp.aktif && (
            <>
              <Field label="Kart no (SİMÜLASYON, 0000 ile biterse reddedilir)" value={kart} onChangeText={setKart} keyboardType="number-pad" />
              <Button title={`${para(sp.package.fiyat)} öde`} onPress={() => ode(sp)} loading={yukleniyor} variant="success" />
            </>
          )}
        </Card>
      ))}

      <SectionTitle>Satın alınabilir paketler</SectionTitle>
      {katalog.data?.map((p) => (
        <Card key={p.id}>
          <Text style={{ fontWeight: '700', color: renk.yazi }}>{p.ad}</Text>
          <Text style={{ color: renk.soluk, marginVertical: 4 }}>
            {p.dersSayisi} ders · {para(p.fiyat)}
          </Text>
          <Button small title="Satın al" onPress={() => satinAl(p)} disabled={yukleniyor} />
        </Card>
      ))}
      <Text style={{ color: renk.soluk, fontSize: 12, marginTop: 8 }}>
        Ödeme bir simülasyondur; gerçek para çekilmez.
      </Text>
    </Screen>
  );
}
