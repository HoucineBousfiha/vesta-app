import { Stack } from 'expo-router';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        presentation: 'transparentModal',
        animation: 'none',
        contentStyle: { backgroundColor: 'transparent' },
        // The native swipe-to-dismiss gesture must stay off — AuthSheet's
        // own Pan gesture is the only thing that should be driving the
        // open/close motion; having both active meant two gesture
        // recognizers were fighting over the same drag, producing a jump.
        gestureEnabled: false,
      }}
    />
  );
}
