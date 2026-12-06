import { Text, View } from 'react-native';
import { api } from '@/lib/api';
import { useAction, useGet } from '@/lib/hooks';
import { DURUM_AD, tarihSaat } from '@/lib/format';
import type { Booking } from '@/lib/types';
import { Badge, Button, Card, DataView, Empty, ErrorText, Loading, Row, Screen, Title, durumRenk, renk } from '@/components/ui';

// EĞİTMEN: gelen randevular - onayla / iptal / tamamla
export default function TutorBookings() {
  const q = useGet<Booking[]>(['bookings'], '/bookings');
  const { hata, calistir } = useAction([['bookings'], ['availability', 'mine']]);
  const durumVer = (b: Booking, durum: string) => calistir(() => api.patch(`/bookings/${b.id}/status`, { durum }));

  return (
    <Screen onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
      <Title sub="Öğrencilerden gelen talepler">Randevular</Title>
      <ErrorText>{hata}</ErrorText>
      {q.isLoading && <Loading />}
      {q.data?.length === 0 && <Empty>Henüz randevu yok.</Empty>}
      {q.data && q.data.length > 0 && (
        <DataView
          satirlar={q.data}
          anahtar={(b) => b.id}
          kolonlar={[
            { baslik: 'Öğrenci', goster: (b) => b.student.user.ad },
            { baslik: 'Zaman', goster: (b) => tarihSaat(b.baslangic), genislik: 170 },
            { baslik: 'Durum', goster: (b) => <Badge label={DURUM_AD[b.durum]} color={durumRenk(b.durum)} /> },
          ]}
          aksiyon={(b) => (
            <>
              {b.durum === 'pending' && <Button small variant="success" title="Onayla" onPress={() => durumVer(b, 'confirmed')} />}
              {b.durum === 'confirmed' && <Button small title="Tamamlandı" onPress={() => durumVer(b, 'completed')} />}
              {(b.durum === 'pending' || b.durum === 'confirmed') && <Button small variant="ghost" title="İptal" onPress={() => durumVer(b, 'cancelled')} />}
            </>
          )}
          kart={(b) => (
            <Card key={b.id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: renk.yazi }}>{b.student.user.ad}</Text>
              <Badge label={DURUM_AD[b.durum]} color={durumRenk(b.durum)} />
            </View>
            <Text style={{ color: renk.soluk, marginVertical: 6 }}>{tarihSaat(b.baslangic)}</Text>
            {b.notlar ? <Text style={{ color: renk.yazi, marginBottom: 6 }}>Not: {b.notlar}</Text> : null}
            <Row>
              {b.durum === 'pending' && <Button small variant="success" title="Onayla" onPress={() => durumVer(b, 'confirmed')} />}
              {b.durum === 'confirmed' && <Button small title="Tamamlandı" onPress={() => durumVer(b, 'completed')} />}
              {(b.durum === 'pending' || b.durum === 'confirmed') && <Button small variant="ghost" title="İptal" onPress={() => durumVer(b, 'cancelled')} />}
            </Row>
          </Card>
          )}
        />
      )}
    </Screen>
  );
}
