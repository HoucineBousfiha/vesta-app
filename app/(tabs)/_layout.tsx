import { Tabs } from 'expo-router';

import { TabBar } from '../../components/TabBar';

export default function TabLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="explore" options={{ title: 'Explore' }} />
      <Tabs.Screen name="try-on" options={{ title: 'Try On' }} />
      <Tabs.Screen name="inbox" options={{ title: 'Inbox' }} />
      <Tabs.Screen name="wardrobe" options={{ title: 'Wardrobe' }} />
    </Tabs>
  );
}
