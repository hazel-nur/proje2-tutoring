import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { useGet } from '@/lib/hooks';
import { para } from '@/lib/format';
import type { Subject, Tutor } from '@/lib/types';
import { Badge, Card, Chip, DataView, Empty, ErrorText, Field, Loading, Row, Screen, Title, renk, yildiz } from '@/components/ui';

// ÖĞRENCİ: eğitmen ara (ad/bio + ders filtresi)
export default function TutorsScreen() {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const subjects = useGet<Subject[]>(['subjects'], '/subjects');
  const params = new URLSearchParams({ ...(q ? { q } : {}), ...(subjectId ? { subjectId } : {}) }).toString();
  const tutors = useGet<Tutor[]>(['tutors', q, subjectId], `/tutor-profiles${params ? `?${params}` : ''}`);

  return (
    <Screen onRefresh={() => tutors.refetch()} refreshing={tutors.isRefetching}>
      <Title sub="Derse ve isme göre ara">Eğitmen ara</Title>
      <Field label="Ara" value={q} onChangeText={setQ} placeholder="Ad veya konu…" />
      <Row style={{ marginBottom: 12 }}>
        <Chip label="Tümü" active={!subjectId} onPress={() => setSubjectId('')} />
        {subjects.data?.map((s) => (
          <Chip key={s.id} label={s.ad} active={subjectId === s.id} onPress={() => setSubjectId(s.id)} />
        ))}
      </Row>
      {tutors.isLoading && <Loading />}
      {tutors.isError && !tutors.data && <ErrorText>Eğitmenler yüklenemedi.</ErrorText>}
      {tutors.data?.length === 0 && <Empty>Eğitmen bulunamadı.</Empty>}
      {tutors.data && tutors.data.length > 0 && (
        <DataView
          satirlar={tutors.data}
          anahtar={(t) => t.id}
          onPress={(t) => router.push(`/tutor/${t.id}`)}
          kolonlar={[
            { baslik: 'Eğitmen', goster: (t) => t.user.ad },
            { baslik: 'Dersler', goster: (t) => t.subjects.map((s) => s.ad).join(', ') || '—', genislik: 180 },
            { baslik: 'Ücret', goster: (t) => `${para(t.saatlikUcret)}/sa`, genislik: 110 },
            { baslik: 'Deneyim', goster: (t) => `${t.deneyimYili} yıl`, genislik: 110 },
            { baslik: 'Puan', goster: (t) => yildiz(t.ortalamaPuan), genislik: 130 },
          ]}
          kart={(t) => (
            <Card>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 17, fontWeight: '700', color: renk.yazi }}>{t.user.ad}</Text>
                <Text style={{ fontWeight: '700', color: renk.birincil }}>{para(t.saatlikUcret)}/sa</Text>
              </View>
              <Text style={{ color: renk.soluk, marginVertical: 6 }} numberOfLines={2}>
                {t.bio || 'Biyografi yok'}
              </Text>
              <Row>
                {t.subjects.map((s) => (
                  <Badge key={s.id} label={s.ad} color="blue" />
                ))}
              </Row>
              <Text style={{ color: renk.soluk, fontSize: 12, marginTop: 8 }}>
                {yildiz(t.ortalamaPuan)} · {t.deneyimYili} yıl deneyim
              </Text>
            </Card>
          )}
        />
      )}
    </Screen>
  );
}
