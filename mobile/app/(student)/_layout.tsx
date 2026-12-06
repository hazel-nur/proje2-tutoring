import { Tabs } from 'expo-router';
import { tabIcon } from '@/components/tabIcon';

export default function StudentTabs() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: '#4f46e5' }}>
      <Tabs.Screen name="tutors" options={{ title: 'Eğitmen ara', tabBarIcon: tabIcon('search') }} />
      <Tabs.Screen name="bookings" options={{ title: 'Randevularım', tabBarIcon: tabIcon('calendar') }} />
      <Tabs.Screen name="packages" options={{ title: 'Paketlerim', tabBarIcon: tabIcon('albums') }} />
      <Tabs.Screen name="reviews" options={{ title: 'Yorumlarım', tabBarIcon: tabIcon('star') }} />
      <Tabs.Screen name="more" options={{ title: 'Daha fazla', tabBarIcon: tabIcon('ellipsis-horizontal') }} />
    </Tabs>
  );
}
