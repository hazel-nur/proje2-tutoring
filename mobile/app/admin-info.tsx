import { Text } from 'react-native';
import { useAuth } from '@/lib/auth';
import { Button, Card, Screen, Title, renk } from '@/components/ui';

// Admin işlemleri mobilde yoktur; web admin panelinde yapılır.
export default function AdminInfo() {
  const { user, logout } = useAuth();
  return (
    <Screen>
      <Title sub={user?.email}>Merhaba {user?.ad}</Title>
      <Card>
        <Text style={{ color: renk.yazi, marginBottom: 12 }}>
          Admin işlemleri (kullanıcılar, eğitmen onayı, randevular, silinenler, istatistik) web Admin Panelinden yapılır.
        </Text>
        <Button title="Çıkış yap" variant="ghost" onPress={logout} />
      </Card>
    </Screen>
  );
}
