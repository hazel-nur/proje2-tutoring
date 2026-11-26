import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import { api } from '@/lib/api';
import { useAction } from '@/lib/hooks';
import { Button, ErrorText, Field, Row, Chip, Screen, Title } from '@/components/ui';

// Tamamlanmış randevu için puan + yorum
export default function ReviewScreen() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const router = useRouter();
  const [puan, setPuan] = useState(5);
  const [yorum, setYorum] = useState('');
  const { hata, yukleniyor, calistir } = useAction([['bookings'], ['reviews']]);

  async function gonder() {
    const ok = await calistir(() => api.post('/reviews', { bookingId, puan, ...(yorum ? { yorum } : {}) }));
    if (ok) {
      Alert.alert('Teşekkürler', 'Yorumun kaydedildi.');
      router.back();
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <Button title="‹ Geri" variant="ghost" small onPress={() => router.back()} />
      <Title sub="Dersin nasıldı?">Yorum yaz</Title>
      <Row style={{ marginBottom: 14 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Chip key={n} label={`${n} ★`} active={puan === n} onPress={() => setPuan(n)} />
        ))}
      </Row>
      <Field label="Yorumun (isteğe bağlı)" value={yorum} onChangeText={setYorum} multiline numberOfLines={4} autoCapitalize="sentences" />
      <ErrorText>{hata}</ErrorText>
      <Button title="Gönder" onPress={gonder} loading={yukleniyor} />
    </Screen>
  );
}
