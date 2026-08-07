import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { View } from 'react-native';

import { Colors } from '../constants/theme';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Azonix: require('../assets/fonts/Azonix.otf'),
  });

  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: Colors.background }} />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
