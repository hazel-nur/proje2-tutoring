import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { api } from '@/lib/api';
import { useAction, useGet } from '@/lib/hooks';
import type { Subject, Tutor } from '@/lib/types';
import { Badge, Button, Card, Chip, ErrorText, Field, Loading, Row, Screen, SectionTitle, Title, renk, yildiz } from '@/components/ui';

// EĞİTMEN: profil düzenle (bio, ücret, deneyim, dersler). Onay durumunu gösterir.
export default function TutorProfile() {
  const me = useGet<Tutor>(['tutor', 'me'], '/tutor-profiles/me');
  const subjects = useGet<Subject[]>(['subjects'], '/subjects');
  const [bio, setBio] = useState('');
  const [ucret, setUcret] = useState('');
  const [deneyim, setDeneyim] = useState('');
  const [secili, setSecili] = useState<string[]>([]);
  const [kaydedildi, setKaydedildi] = useState(false);
  const { hata, yukleniyor, calistir } = useAction([['tutor', 'me']]);

  useEffect(() => {
    if (me.data) {
      setBio(me.data.bio);
      setUcret(String(me.data.saatlikUcret));
      setDeneyim(String(me.data.deneyimYili));
      setSecili(me.data.subjects.map((s) => s.id));
    }
  }, [me.data]);

  const toggle = (id: string) => setSecili((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));

  async function kaydet() {
    setKaydedildi(false);
    const ok = await calistir(() =>
      api.patch('/tutor-profiles/me', { bio, saatlikUcret: Number(ucret) || 0, deneyimYili: Number(deneyim) || 0, subjectIds: secili }),
    );
    if (ok) setKaydedildi(true);
  }

  return (
    <Screen onRefresh={() => me.refetch()} refreshing={me.isRefetching}>
      <Title sub={me.data ? yildiz(me.data.ortalamaPuan) : undefined}>Profilim</Title>
      {me.isLoading && <Loading />}
      {me.data && (
        <>
          <Row style={{ marginBottom: 12 }}>
            {me.data.onayli ? <Badge label="Admin onaylı" color="green" /> : <Badge label="Onay bekliyor: öğrenciler seni henüz göremez" color="amber" />}
          </Row>
          <Card>
            <Field label="Hakkımda" value={bio} onChangeText={setBio} multiline numberOfLines={4} autoCapitalize="sentences" />
            <Field label="Saatlik ücret (₺)" value={ucret} onChangeText={setUcret} keyboardType="number-pad" />
            <Field label="Deneyim (yıl)" value={deneyim} onChangeText={setDeneyim} keyboardType="number-pad" />
            <Text style={{ color: renk.soluk, marginBottom: 6 }}>Verdiğim dersler</Text>
            <Row style={{ marginBottom: 12 }}>
              {subjects.data?.map((s) => (
                <Chip key={s.id} label={s.ad} active={secili.includes(s.id)} onPress={() => toggle(s.id)} />
              ))}
            </Row>
            <ErrorText>{hata}</ErrorText>
            {kaydedildi && <Text style={{ color: renk.basari, marginBottom: 8 }}>Kaydedildi.</Text>}
            <Button title="Kaydet" onPress={kaydet} loading={yukleniyor} />
          </Card>
          <SectionTitle>Profil fotoğrafı</SectionTitle>
          <Text style={{ color: renk.soluk }}>"Daha fazla" sekmesindeki Kamera ve fotoğraf ekranından fotoğraf seçebilirsin.</Text>
        </>
      )}
    </Screen>
  );
}
