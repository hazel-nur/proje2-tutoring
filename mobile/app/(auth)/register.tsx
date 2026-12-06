import { Link } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { hataMesaji } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Button, Chip, ErrorText, Field, Row, Screen, Title, renk } from '@/components/ui';

const ROLLER = ['Öğrenci', 'Eğitmen', 'Veli'] as const;

export default function Register() {
  const { register } = useAuth();
  const [ad, setAd] = useState('');
  const [email, setEmail] = useState('');
  const [sifre, setSifre] = useState('');
  const [role, setRole] = useState<(typeof ROLLER)[number]>('Öğrenci');
  const [hata, setHata] = useState('');
  const [yukleniyor, setYukleniyor] = useState(false);

  async function gonder() {
    setHata('');
    setYukleniyor(true);
    try {
      await register(ad.trim(), email.trim(), sifre, role);
    } catch (e) {
      setHata(hataMesaji(e));
    } finally {
      setYukleniyor(false);
    }
  }

  return (
    <Screen>
      <View style={{ marginTop: 32 }}>
        <Title sub="Rolünü seç ve hemen başla.">Kayıt ol</Title>
        <Text style={{ color: renk.soluk, fontSize: 13, marginBottom: 6 }}>Rol</Text>
        <Row style={{ marginBottom: 14 }}>
          {ROLLER.map((r) => (
            <Chip key={r} label={r} active={role === r} onPress={() => setRole(r)} />
          ))}
        </Row>
        <Field label="Ad Soyad" value={ad} onChangeText={setAd} autoCapitalize="words" />
        <Field label="E-posta" value={email} onChangeText={setEmail} keyboardType="email-address" />
        <Field label="Şifre (en az 6 karakter)" value={sifre} onChangeText={setSifre} secureTextEntry />
        {role === 'Eğitmen' && (
          <Text style={{ color: renk.uyari, fontSize: 13, marginBottom: 10 }}>
            Eğitmen hesapları Admin onayından sonra öğrencilere görünür.
          </Text>
        )}
        <ErrorText>{hata}</ErrorText>
        <Button title="Kayıt ol" onPress={gonder} loading={yukleniyor} disabled={!ad || !email || sifre.length < 6} />
        <Text style={{ textAlign: 'center', marginTop: 20, color: renk.soluk }}>
          Zaten hesabın var mı?{' '}
          <Link href="/(auth)/login" style={{ color: renk.birincil, fontWeight: '600' }}>
            Giriş yap
          </Link>
        </Text>
      </View>
    </Screen>
  );
}
