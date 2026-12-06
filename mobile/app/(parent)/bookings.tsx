import { Alert, Text, View } from 'react-native';
import { api } from '@/lib/api';
import { useAction, useGet } from '@/lib/hooks';
import { DURUM_AD, tarihSaat } from '@/lib/format';
import type { Booking } from '@/lib/types';
import { Badge, Button, Card, DataView, Empty, ErrorText, Loading, Row, Screen, Title, durumRenk, renk } from '@/components/ui';

// VELİ: çocuğunun randevuları (iptal edebilir)
export default function ParentBookings() {
  const q = useGet<Booking[]>(['bookings'], '/bookings');
  const { hata, calistir } = useAction([['bookings']]);

  function iptal(b: Booking) {
    Alert.alert('Randevu iptal', 'Randevuyu iptal etmek istiyor musun?', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'İptal et', style: 'destructive', onPress: () => calistir(() => api.patch(`/bookings/${b.id}/status`, { durum: 'cancelled' })) },
    ]);
  }

  return (
    <Screen onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
      <Title sub="Çocuklarının programı">Randevular</Title>
      <ErrorText>{hata}</ErrorText>
      {q.isLoading && <Loading />}
      {q.data?.length === 0 && <Empty>Bağlı çocuklarının randevusu yok.</Empty>}
      {q.data && q.data.length > 0 && (
        <DataView
          satirlar={q.data}
          anahtar={(b) => b.id}
          kolonlar={[
            { baslik: 'Öğrenci', goster: (b) => b.student.user.ad },
            { baslik: 'Eğitmen', goster: (b) => b.tutor.user.ad },
            { baslik: 'Zaman', goster: (b) => tarihSaat(b.baslangic), genislik: 170 },
            { baslik: 'Durum', goster: (b) => <Badge label={DURUM_AD[b.durum]} color={durumRenk(b.durum)} /> },
          ]}
          aksiyon={(b) =>
            b.durum === 'pending' || b.durum === 'confirmed' ? <Button small variant="ghost" title="İptal et" onPress={() => iptal(b)} /> : null
          }
          kart={(b) => (
            <Card key={b.id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: renk.yazi }}>{b.student.user.ad}</Text>
              <Badge label={DURUM_AD[b.durum]} color={durumRenk(b.durum)} />
            </View>
            <Text style={{ color: renk.yazi, marginTop: 4 }}>Eğitmen: {b.tutor.user.ad}</Text>
            <Text style={{ color: renk.soluk, marginVertical: 4 }}>{tarihSaat(b.baslangic)}</Text>
            <Row>{(b.durum === 'pending' || b.durum === 'confirmed') && <Button small variant="ghost" title="İptal et" onPress={() => iptal(b)} />}</Row>
          </Card>
          )}
        />
      )}
    </Screen>
  );
}
