import { Tabs } from 'expo-router';
import { tabIcon } from '@/components/tabIcon';

export default function TutorTabs() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: '#4f46e5' }}>
      <Tabs.Screen name="availability" options={{ title: 'Müsaitlik', tabBarIcon: tabIcon('time') }} />
      <Tabs.Screen name="bookings" options={{ title: 'Randevular', tabBarIcon: tabIcon('calendar') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil', tabBarIcon: tabIcon('person') }} />
      <Tabs.Screen name="more" options={{ title: 'Daha fazla', tabBarIcon: tabIcon('ellipsis-horizontal') }} />
    </Tabs>
  );
}
