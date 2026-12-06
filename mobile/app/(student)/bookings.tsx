import { useRouter } from 'expo-router';
import { Alert, Text, View } from 'react-native';
import { api } from '@/lib/api';
import { useAction, useGet } from '@/lib/hooks';
import { DURUM_AD, tarihSaat } from '@/lib/format';
import type { Booking } from '@/lib/types';
import { Badge, Button, Card, DataView, Empty, ErrorText, Loading, Row, Screen, Title, durumRenk, renk } from '@/components/ui';

// ÖĞRENCİ: randevularım, iptal, tamamlanan derse yorum yaz
export default function StudentBookings() {
  const router = useRouter();
  const q = useGet<Booking[]>(['bookings'], '/bookings');
  const { hata, calistir } = useAction([['bookings'], ['student-packages']]);

  function iptal(b: Booking) {
    Alert.alert('Randevu iptal', 'Randevuyu iptal etmek istiyor musun?', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'İptal et', style: 'destructive', onPress: () => calistir(() => api.patch(`/bookings/${b.id}/status`, { durum: 'cancelled' })) },
    ]);
  }

  return (
    <Screen onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
      <Title sub="Geçmiş ve gelecek dersler">Randevularım</Title>
      <ErrorText>{hata}</ErrorText>
      {q.isLoading && <Loading />}
      {q.data?.length === 0 && <Empty>Henüz randevun yok. "Eğitmen ara" sekmesinden başla.</Empty>}
      {q.data && q.data.length > 0 && (
        <DataView
          satirlar={q.data}
          anahtar={(b) => b.id}
          kolonlar={[
            { baslik: 'Eğitmen', goster: (b) => b.tutor.user.ad },
            { baslik: 'Zaman', goster: (b) => tarihSaat(b.baslangic), genislik: 170 },
            { baslik: 'Durum', goster: (b) => <Badge label={DURUM_AD[b.durum]} color={durumRenk(b.durum)} /> },
          ]}
          aksiyon={(b) => (
            <>
              {(b.durum === 'pending' || b.durum === 'confirmed') && <Button small variant="ghost" title="İptal et" onPress={() => iptal(b)} />}
              {b.durum === 'completed' && !b.review && <Button small title="Yorum yaz" onPress={() => router.push(`/review/${b.id}`)} />}
              {b.review && <Text style={{ color: renk.basari }}>{'★'.repeat(b.review.puan)}</Text>}
            </>
          )}
          kart={(b) => (
            <Card key={b.id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: renk.yazi }}>{b.tutor.user.ad}</Text>
              <Badge label={DURUM_AD[b.durum]} color={durumRenk(b.durum)} />
            </View>
            <Text style={{ color: renk.soluk, marginVertical: 6 }}>{tarihSaat(b.baslangic)}</Text>
            {b.studentPackageId && <Text style={{ color: renk.soluk, fontSize: 12 }}>Paketten düşüldü</Text>}
            <Row style={{ marginTop: 6 }}>
              {(b.durum === 'pending' || b.durum === 'confirmed') && <Button small variant="ghost" title="İptal et" onPress={() => iptal(b)} />}
              {b.durum === 'completed' && !b.review && <Button small title="Yorum yaz" onPress={() => router.push(`/review/${b.id}`)} />}
              {b.review && <Text style={{ color: renk.basari }}>Yorumun: {'★'.repeat(b.review.puan)}</Text>}
            </Row>
          </Card>
          )}
        />
      )}
    </Screen>
  );
}
