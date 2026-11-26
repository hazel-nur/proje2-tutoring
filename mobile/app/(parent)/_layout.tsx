import { Tabs } from 'expo-router';
import { tabIcon } from '@/components/tabIcon';

export default function ParentTabs() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: '#4f46e5' }}>
      <Tabs.Screen name="children" options={{ title: 'Çocuklarım', tabBarIcon: tabIcon('people') }} />
      <Tabs.Screen name="bookings" options={{ title: 'Randevular', tabBarIcon: tabIcon('calendar') }} />
      <Tabs.Screen name="payments" options={{ title: 'Ödemeler', tabBarIcon: tabIcon('card') }} />
      <Tabs.Screen name="more" options={{ title: 'Daha fazla', tabBarIcon: tabIcon('ellipsis-horizontal') }} />
    </Tabs>
  );
}
