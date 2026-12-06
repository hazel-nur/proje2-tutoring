import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { api } from '@/lib/api';
import { useAction, useGet } from '@/lib/hooks';
import { gun, para, saat } from '@/lib/format';
import type { Availability, Review, StudentPackage, Tutor } from '@/lib/types';
import { Badge, Button, Card, Chip, Empty, ErrorText, Loading, Row, Screen, SectionTitle, Title, renk, yildiz } from '@/components/ui';

const SLOT_DAKIKA = 60;

// Müsaitlik aralığını 60 dk'lık parçalara böl, dolu olanları ve geçmişi çıkar
function slotlar(a: Availability): { bas: Date; bit: Date }[] {
  const out: { bas: Date; bit: Date }[] = [];
  const dolu = (a.doluAraliklar ?? []).map((d) => [new Date(d.baslangic), new Date(d.bitis)] as const);
  const bitis = new Date(a.bitis);
  for (let t = new Date(a.baslangic); t.getTime() + SLOT_DAKIKA * 60000 <= bitis.getTime(); t = new Date(t.getTime() + SLOT_DAKIKA * 60000)) {
    const sonu = new Date(t.getTime() + SLOT_DAKIKA * 60000);
    const cakisiyor = dolu.some(([b, e]) => b < sonu && e > t);
    if (!cakisiyor && t > new Date()) out.push({ bas: t, bit: sonu });
  }
  return out;
}

// ÖĞRENCİ: eğitmen detayı, yorumlar ve randevu al
export default function TutorDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const tutor = useGet<Tutor>(['tutor', id], `/tutor-profiles/${id}`);
  const musaitlik = useGet<Availability[]>(['availability', id], `/availabilities?tutorId=${id}`);
  const yorumlar = useGet<Review[]>(['reviews', id], `/reviews?tutorId=${id}`);
  const paketler = useGet<StudentPackage[]>(['student-packages'], '/student-packages');
  const [secili, setSecili] = useState<{ bas: Date; bit: Date } | null>(null);
  const [paketId, setPaketId] = useState('');
  const { hata, yukleniyor, calistir } = useAction([['bookings'], ['availability', id], ['student-packages']]);

  const kullanilabilirPaketler = useMemo(() => (paketler.data ?? []).filter((p) => p.aktif && p.kalanDers > 0), [paketler.data]);

  async function randevuAl() {
    if (!secili) return;
    const sonuc = await calistir(() =>
      api.post('/bookings', {
        tutorId: id,
        baslangic: secili.bas.toISOString(),
        bitis: secili.bit.toISOString(),
        ...(paketId ? { studentPackageId: paketId } : {}),
      }),
    );
    if (sonuc) {
      Alert.alert('Randevu oluşturuldu', 'Eğitmen onayladığında durumu "Onaylandı" olacak.');
      router.replace('/(student)/bookings');
    }
  }

  const t = tutor.data;
  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <Button title="‹ Geri" variant="ghost" small onPress={() => router.back()} />
      {tutor.isLoading && <Loading />}
      {t && (
        <>
          <View style={{ marginTop: 12 }}>
            <Title sub={`${yildiz(t.ortalamaPuan)} (${t.yorumSayisi} yorum) · ${t.deneyimYili} yıl deneyim`}>{t.user.ad}</Title>
          </View>
          <Card>
            <Text style={{ color: renk.yazi }}>{t.bio || 'Biyografi yok.'}</Text>
            <Row style={{ marginTop: 10 }}>
              {t.subjects.map((s) => (
                <Badge key={s.id} label={s.ad} color="blue" />
              ))}
              <Text style={{ fontWeight: '700', color: renk.birincil }}>{para(t.saatlikUcret)} / saat</Text>
            </Row>
          </Card>

          <SectionTitle>Müsait saatler</SectionTitle>
          {musaitlik.isLoading && <Loading />}
          {musaitlik.data?.length === 0 && <Empty>Eğitmenin yakında müsait saati yok.</Empty>}
          {musaitlik.data?.map((a) => {
            const liste = slotlar(a);
            if (liste.length === 0) return null;
            return (
              <Card key={a.id}>
                <Text style={{ fontWeight: '600', marginBottom: 8, color: renk.yazi }}>{gun(a.baslangic)}</Text>
                <Row>
                  {liste.map((s) => (
                    <Chip
                      key={s.bas.toISOString()}
                      label={`${saat(s.bas.toISOString())}–${saat(s.bit.toISOString())}`}
                      active={secili?.bas.getTime() === s.bas.getTime()}
                      onPress={() => setSecili(s)}
                    />
                  ))}
                </Row>
              </Card>
            );
          })}

          {secili && (
            <Card style={{ borderColor: renk.birincil }}>
              <Text style={{ fontWeight: '700', color: renk.yazi }}>
                {gun(secili.bas.toISOString())}, {saat(secili.bas.toISOString())}–{saat(secili.bit.toISOString())}
              </Text>
              {kullanilabilirPaketler.length > 0 && (
                <>
                  <Text style={{ color: renk.soluk, marginTop: 10, marginBottom: 6 }}>Ödeme: paketten düş (isteğe bağlı)</Text>
                  <Row>
                    <Chip label="Paket kullanma" active={!paketId} onPress={() => setPaketId('')} />
                    {kullanilabilirPaketler.map((p) => (
                      <Chip key={p.id} label={`${p.package.ad} (${p.kalanDers} kaldı)`} active={paketId === p.id} onPress={() => setPaketId(p.id)} />
                    ))}
                  </Row>
                </>
              )}
              <ErrorText>{hata}</ErrorText>
              <View style={{ marginTop: 12 }}>
                <Button title="Randevu al" onPress={randevuAl} loading={yukleniyor} />
              </View>
            </Card>
          )}

          <SectionTitle>Yorumlar</SectionTitle>
          {yorumlar.data?.length === 0 && <Empty>Henüz yorum yok.</Empty>}
          {yorumlar.data?.map((r) => (
            <Card key={r.id}>
              <Text style={{ fontWeight: '600' }}>
                {'★'.repeat(r.puan)} <Text style={{ color: renk.soluk, fontWeight: '400' }}>{r.author.ad}</Text>
              </Text>
              {r.yorum ? <Text style={{ marginTop: 4, color: renk.yazi }}>{r.yorum}</Text> : null}
            </Card>
          ))}
        </>
      )}
      {tutor.isError && !t && <ErrorText>Eğitmen yüklenemedi.</ErrorText>}
    </Screen>
  );
}
