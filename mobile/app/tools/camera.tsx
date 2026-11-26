import * as ImagePicker from 'expo-image-picker';
import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Platform, Text } from 'react-native';
import axios from 'axios';
import { api, hataMesaji } from '@/lib/api';
import { Button, Card, ErrorText, Row, Screen, Title, renk } from '@/components/ui';

// Örnek: kamera / galeri izni, fotoğraf çekme-seçme, (S3 açıksa) presigned URL ile yükleme
export default function CameraScreen() {
  const router = useRouter();
  const [uri, setUri] = useState<string | null>(null);
  const [mesaj, setMesaj] = useState('');
  const [hata, setHata] = useState('');
  const [yukleniyor, setYukleniyor] = useState(false);

  async function sec(kaynak: 'kamera' | 'galeri') {
    setHata('');
    setMesaj('');
    const izin =
      kaynak === 'kamera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!izin.granted) {
      setHata('İzin verilmedi. Ayarlardan izin verebilirsin.');
      return;
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 };
    const r = kaynak === 'kamera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (!r.canceled) setUri(r.assets[0].uri);
  }

  async function yukle() {
    if (!uri) return;
    setHata('');
    setYukleniyor(true);
    try {
      const durum = await api.get<{ enabled: boolean }>('/storage/status');
      if (!durum.data.enabled) {
        setMesaj('Sunucuda depolama (S3) kapalı; fotoğraf sadece bu cihazda önizleniyor.');
        return;
      }
      const tip = uri.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
      const { data } = await api.post<{ uploadUrl: string; key: string; headers: Record<string, string> }>('/storage/presign-upload', { contentType: tip });
      const blob = await (await fetch(uri)).blob();
      await axios.put(data.uploadUrl, blob, { headers: data.headers });
      setMesaj(`Yüklendi. Anahtar: ${data.key}`);
    } catch (e) {
      setHata(hataMesaji(e));
    } finally {
      setYukleniyor(false);
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <Button title="‹ Geri" variant="ghost" small onPress={() => router.back()} />
      <Title sub="expo-image-picker">Kamera ve fotoğraf</Title>
      {uri && <Image source={{ uri }} style={{ width: 200, height: 200, borderRadius: 100, alignSelf: 'center', marginBottom: 16 }} />}
      <Row>
        {Platform.OS !== 'web' && <Button title="Fotoğraf çek" onPress={() => sec('kamera')} />}
        <Button title="Galeriden seç" variant="ghost" onPress={() => sec('galeri')} />
      </Row>
      {uri && (
        <Card style={{ marginTop: 16 }}>
          <Button title="Sunucuya yükle" onPress={yukle} loading={yukleniyor} />
        </Card>
      )}
      <ErrorText>{hata}</ErrorText>
      {mesaj ? <Text style={{ color: renk.basari, marginTop: 10 }}>{mesaj}</Text> : null}
    </Screen>
  );
}
