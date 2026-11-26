import { useState } from 'react';
import { Text } from 'react-native';
import { api } from '@/lib/api';
import { useAction, useGet } from '@/lib/hooks';
import { ODEME_AD, para, tarihSaat } from '@/lib/format';
import type { Payment, StudentPackage } from '@/lib/types';
import { Badge, Button, Card, Empty, ErrorText, Field, Loading, Row, Screen, SectionTitle, Title, durumRenk, renk } from '@/components/ui';

// VELİ: çocuğunun ödenmemiş paketleri + ödeme geçmişi (ödeme SİMÜLASYON)
export default function ParentPayments() {
  const odemeler = useGet<Payment[]>(['payments'], '/payments');
  const paketler = useGet<StudentPackage[]>(['student-packages'], '/student-packages');
  const [kart, setKart] = useState('4242424242424242');
  const { hata, yukleniyor, calistir } = useAction([['payments'], ['student-packages']]);
  const bekleyen = (paketler.data ?? []).filter((p) => !p.aktif);

  return (
    <Screen onRefresh={() => odemeler.refetch()} refreshing={odemeler.isRefetching}>
      <Title sub="Ödeme simülasyonudur, gerçek para çekilmez">Ödemeler</Title>
      <ErrorText>{hata}</ErrorText>
      {bekleyen.length > 0 && <SectionTitle>Ödeme bekleyen paketler</SectionTitle>}
      {bekleyen.map((sp) => (
        <Card key={sp.id}>
          <Text style={{ fontWeight: '700', color: renk.yazi }}>
            {sp.package.ad} · {sp.student.user.ad}
          </Text>
          <Field label="Kart no (0000 ile biterse reddedilir)" value={kart} onChangeText={setKart} keyboardType="number-pad" />
          <Button
            variant="success"
            title={`${para(sp.package.fiyat)} öde`}
            loading={yukleniyor}
            onPress={() => calistir(() => api.post('/payments', { studentPackageId: sp.id, kartNo: kart }))}
          />
        </Card>
      ))}

      <SectionTitle>Ödeme geçmişi</SectionTitle>
      {odemeler.isLoading && <Loading />}
      {odemeler.data?.length === 0 && <Empty>Henüz ödeme yok.</Empty>}
      {odemeler.data?.map((o) => (
        <Card key={o.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ fontWeight: '700', color: renk.yazi }}>{para(o.tutar)}</Text>
            <Badge label={ODEME_AD[o.durum]} color={durumRenk(o.durum)} />
          </Row>
          <Text style={{ color: renk.soluk, marginTop: 4 }}>{o.studentPackage?.package.ad ?? 'Tek ders'}</Text>
          <Text style={{ color: renk.soluk, fontSize: 12 }}>
            {tarihSaat(o.createdAt)} · {o.referans}
          </Text>
        </Card>
      ))}
    </Screen>
  );
}
