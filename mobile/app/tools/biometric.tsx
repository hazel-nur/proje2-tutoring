import * as LocalAuthentication from 'expo-local-authentication';
import { Stack, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { Button, Card, ErrorText, Screen, Title, renk } from '@/components/ui';

// Örnek: parmak izi / Face ID ile doğrulama (expo-local-authentication)
export default function BiometricScreen() {
  const router = useRouter();
  const [destek, setDestek] = useState<'bekle' | 'var' | 'yok' | 'kayitsiz'>('bekle');
  const [sonuc, setSonuc] = useState('');
  const [hata, setHata] = useState('');

  useEffect(() => {
    (async () => {
      const donanim = await LocalAuthentication.hasHardwareAsync();
      if (!donanim) return setDestek('yok');
      const kayitli = await LocalAuthentication.isEnrolledAsync();
      setDestek(kayitli ? 'var' : 'kayitsiz');
    })().catch(() => setDestek('yok'));
  }, []);

  async function dogrula() {
    setHata('');
    setSonuc('');
    const r = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Kimliğini doğrula',
      cancelLabel: 'Vazgeç',
      fallbackLabel: 'Cihaz şifresi',
    });
    if (r.success) setSonuc('Doğrulama başarılı.');
    else setHata(`Doğrulama başarısız (${r.error}).`);
  }

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <Button title="‹ Geri" variant="ghost" small onPress={() => router.back()} />
      <Title sub="expo-local-authentication">Biyometrik doğrulama</Title>
      <Card>
        <Text style={{ color: renk.yazi }}>
          {destek === 'bekle' && 'Kontrol ediliyor…'}
          {destek === 'var' && 'Bu cihazda biyometrik doğrulama kullanılabilir.'}
          {destek === 'kayitsiz' && 'Cihazda kayıtlı parmak izi / yüz yok. Önce cihaz ayarlarından ekleyin.'}
          {destek === 'yok' && 'Bu cihazda biyometrik donanım yok (emülatör/web olabilir).'}
        </Text>
      </Card>
      <Button title="Doğrula" onPress={dogrula} disabled={destek !== 'var'} />
      <ErrorText>{hata}</ErrorText>
      {sonuc ? <Text style={{ color: renk.basari, marginTop: 10 }}>{sonuc}</Text> : null}
    </Screen>
  );
}
