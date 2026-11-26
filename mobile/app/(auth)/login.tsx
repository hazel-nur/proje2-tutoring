import { Link } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { hataMesaji } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Button, ErrorText, Field, Screen, Title, renk } from '@/components/ui';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [sifre, setSifre] = useState('');
  const [hata, setHata] = useState('');
  const [yukleniyor, setYukleniyor] = useState(false);

  async function gonder() {
    setHata('');
    setYukleniyor(true);
    try {
      await login(email.trim(), sifre);
    } catch (e) {
      setHata(hataMesaji(e));
    } finally {
      setYukleniyor(false);
    }
  }

  return (
    <Screen>
      <View style={{ marginTop: 48 }}>
        <Title sub="Eğitmenini bul, randevunu al.">Tutoring'e giriş</Title>
        <Field label="E-posta" value={email} onChangeText={setEmail} keyboardType="email-address" placeholder="ogrenci@tutoring.test" />
        <Field label="Şifre" value={sifre} onChangeText={setSifre} secureTextEntry placeholder="••••••••" />
        <ErrorText>{hata}</ErrorText>
        <Button title="Giriş yap" onPress={gonder} loading={yukleniyor} disabled={!email || !sifre} />
        <Text style={{ textAlign: 'center', marginTop: 20, color: renk.soluk }}>
          Hesabın yok mu?{' '}
          <Link href="/(auth)/register" style={{ color: renk.birincil, fontWeight: '600' }}>
            Kayıt ol
          </Link>
        </Text>
        <Text style={{ textAlign: 'center', marginTop: 28, color: renk.soluk, fontSize: 12 }}>
          Demo hesaplar (şifre: Test1234!): ogrenci@, egitmen@, veli@tutoring.test
        </Text>
      </View>
    </Screen>
  );
}
