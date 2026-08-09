import 'react-native-url-polyfill/auto';
import 'react-native-gesture-handler';

import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AppDrawer } from '../components/AppDrawer';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import { MenuProvider } from '../contexts/MenuContext';
import { NotificationsSync } from '../contexts/NotificationsSync';
import { ThemeProvider, useTheme } from '../contexts/ThemeContext';
import { asyncStoragePersister, queryClient } from '../lib/queryClient';

function RootLayoutNav() {
  const { session, loading, justSignedUp } = useAuth();
  const { colors } = useTheme();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    // Guests can browse (tabs) freely — only kick signed-in users out of the
    // auth screens. Auth-only features (e.g. Try On) gate themselves instead
    // of forcing every unauthenticated visitor through sign-in first.
    const inAuthGroup = segments[0] === '(auth)';
    if (session && inAuthGroup) {
      // This is the ONLY place that navigates on "a session just appeared
      // while still in the (auth) group" — sign-up.tsx deliberately doesn't
      // also call router.replace() itself, since two places independently
      // navigating on the same event is a race (whichever fired last used
      // to win, which in practice was always this plain "/" redirect,
      // skipping the onboarding step entirely).
      //
      // Deliberately NOT calling clearJustSignedUp() here, even though this
      // is the only place that reads the flag to decide where to go — doing
      // so caused a *second* bug: clearing it is a context state update, and
      // if the resulting re-render landed before useSegments() had caught up
      // to the new route (still reporting '(auth)'), this same effect fired
      // again with justSignedUp already back to false and immediately
      // overwrote the onboarding navigation with a plain "/" redirect — a
      // same-tick bounce invisible to the user. The flag is consumed instead
      // from app/onboarding/body-photo.tsx's own mount effect, where it's
      // safe: by the time that screen exists, inAuthGroup is already false,
      // so this effect can't act on the flag changing regardless.
      router.replace(justSignedUp ? '/onboarding/body-photo' : '/');
    }
  }, [session, loading, segments, router, justSignedUp]);

  if (loading) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* The (auth) group's own _layout.tsx sets transparentModal/gestureEnabled
          on its *inner* stack (sign-in <-> sign-up), but the transition INTO
          the group from here — the root stack — needs the same options too,
          or this outer transition (opaque 'card' by default) is what actually
          plays, hiding the screen behind and fighting AuthSheet's animation. */}
      <Stack.Screen
        name="(auth)"
        options={{
          presentation: 'transparentModal',
          animation: 'none',
          contentStyle: { backgroundColor: 'transparent' },
          gestureEnabled: false,
        }}
      />
    </Stack>
  );
}

function RootLayoutContent() {
  const { colors } = useTheme();
  const [fontsLoaded] = useFonts({
    Azonix: require('../assets/fonts/Azonix.otf'),
  });

  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{ persister: asyncStoragePersister }}
    >
      <AuthProvider>
        <NotificationsSync />
        <MenuProvider>
          <AppDrawer>
            <RootLayoutNav />
          </AppDrawer>
        </MenuProvider>
      </AuthProvider>
    </PersistQueryClientProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <RootLayoutContent />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
