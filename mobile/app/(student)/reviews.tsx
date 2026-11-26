import { useRouter } from 'expo-router';
import { Text } from 'react-native';
import { useGet } from '@/lib/hooks';
import { tarihSaat } from '@/lib/format';
import type { Booking, Review } from '@/lib/types';
import { Button, Card, Empty, Loading, Screen, SectionTitle, Title, renk } from '@/components/ui';

// ÖĞRENCİ: yazdığım yorumlar + yorum bekleyen tamamlanmış dersler
export default function StudentReviews() {
  const router = useRouter();
  const yorumlar = useGet<Review[]>(['reviews', 'mine'], '/reviews/mine');
  const randevular = useGet<Booking[]>(['bookings'], '/bookings?durum=completed');
  const bekleyen = (randevular.data ?? []).filter((b) => !b.review);

  return (
    <Screen onRefresh={() => yorumlar.refetch()} refreshing={yorumlar.isRefetching}>
      <Title>Yorumlarım</Title>
      {bekleyen.length > 0 && <SectionTitle>Yorum bekleyen dersler</SectionTitle>}
      {bekleyen.map((b) => (
        <Card key={b.id}>
          <Text style={{ fontWeight: '700', color: renk.yazi }}>{b.tutor.user.ad}</Text>
          <Text style={{ color: renk.soluk, marginVertical: 4 }}>{tarihSaat(b.baslangic)}</Text>
          <Button small title="Yorum yaz" onPress={() => router.push(`/review/${b.id}`)} />
        </Card>
      ))}
      <SectionTitle>Yazdığım yorumlar</SectionTitle>
      {yorumlar.isLoading && <Loading />}
      {yorumlar.data?.length === 0 && <Empty>Henüz yorum yazmadın.</Empty>}
      {yorumlar.data?.map((r) => (
        <Card key={r.id}>
          <Text style={{ fontWeight: '700', color: renk.yazi }}>
            {r.tutor.user.ad} {'★'.repeat(r.puan)}
          </Text>
          {r.yorum ? <Text style={{ marginTop: 4, color: renk.yazi }}>{r.yorum}</Text> : null}
        </Card>
      ))}
    </Screen>
  );
}
