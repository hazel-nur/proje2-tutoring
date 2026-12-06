import * as Location from 'expo-location';
import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { Button, Card, ErrorText, Screen, Title, renk } from '@/components/ui';

// Örnek: konum izni + mevcut konum + adres çözümleme (expo-location)
export default function LocationScreen() {
  const router = useRouter();
  const [konum, setKonum] = useState<Location.LocationObject | null>(null);
  const [adres, setAdres] = useState('');
  const [hata, setHata] = useState('');
  const [yukleniyor, setYukleniyor] = useState(false);

  async function al() {
    setHata('');
    setYukleniyor(true);
    try {
      const izin = await Location.requestForegroundPermissionsAsync();
      if (izin.status !== 'granted') {
        setHata('Konum izni verilmedi.');
        return;
      }
      const k = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setKonum(k);
      const [a] = await Location.reverseGeocodeAsync(k.coords).catch(() => []);
      setAdres(a ? [a.district, a.city, a.country].filter(Boolean).join(', ') : '');
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Konum alınamadı.');
    } finally {
      setYukleniyor(false);
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <Button title="‹ Geri" variant="ghost" small onPress={() => router.back()} />
      <Title sub="expo-location">Konumum</Title>
      <Button title="Konumumu al" onPress={al} loading={yukleniyor} />
      <ErrorText>{hata}</ErrorText>
      {konum && (
        <Card style={{ marginTop: 16 }}>
          <Text style={{ color: renk.yazi }}>Enlem: {konum.coords.latitude.toFixed(5)}</Text>
          <Text style={{ color: renk.yazi }}>Boylam: {konum.coords.longitude.toFixed(5)}</Text>
          <Text style={{ color: renk.soluk, marginTop: 6 }}>Doğruluk: ±{Math.round(konum.coords.accuracy ?? 0)} m</Text>
          {adres ? <Text style={{ color: renk.yazi, marginTop: 6 }}>{adres}</Text> : null}
        </Card>
      )}
    </Screen>
  );
}
