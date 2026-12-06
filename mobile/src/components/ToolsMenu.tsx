import { useRouter } from 'expo-router';
import { Text } from 'react-native';
import { useAuth } from '@/lib/auth';
import { Button, Card, Screen, SectionTitle, Title, renk } from '@/components/ui';

// Tüm rollerde "Daha fazla" sekmesi: cihaz özellikleri örnekleri + çıkış
export default function ToolsMenu() {
  const router = useRouter();
  const { user, logout } = useAuth();
  return (
    <Screen>
      <Title sub={`${user?.email} · ${user?.role}`}>{user?.ad}</Title>
      <SectionTitle>Cihaz özellikleri (örnek ekranlar)</SectionTitle>
      <Card>
        <Text style={{ color: renk.soluk, marginBottom: 8 }}>Kamera / galeri: profil fotoğrafı seç ve (depolama açıksa) yükle.</Text>
        <Button title="Kamera ve fotoğraf" variant="ghost" onPress={() => router.push('/tools/camera')} />
      </Card>
      <Card>
        <Text style={{ color: renk.soluk, marginBottom: 8 }}>Konum: bulunduğun yeri al (yakın eğitmen fikri için).</Text>
        <Button title="Konumum" variant="ghost" onPress={() => router.push('/tools/location')} />
      </Card>
      <Card>
        <Text style={{ color: renk.soluk, marginBottom: 8 }}>Biyometrik: parmak izi / Face ID ile doğrulama.</Text>
        <Button title="Biyometrik doğrulama" variant="ghost" onPress={() => router.push('/tools/biometric')} />
      </Card>
      <SectionTitle>Hesap</SectionTitle>
      <Button title="Çıkış yap" variant="danger" onPress={logout} />
    </Screen>
  );
}
