import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { AuthSheet } from '../../components/AuthSheet';
import { AuthTextField } from '../../components/AuthTextField';
import { OAuthButton } from '../../components/OAuthButton';
import { ThemeColors } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';

export default function SignInScreen() {
  const router = useRouter();
  const { signInWithPassword, signInWithOAuth } = useAuth();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOAuthSubmitting, setIsOAuthSubmitting] = useState(false);

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const handleSignIn = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Missing info', 'Enter your email and password to sign in.');
      return;
    }
    setIsSubmitting(true);
    const { error } = await signInWithPassword(email.trim(), password);
    setIsSubmitting(false);
    if (error) {
      Alert.alert('Sign in failed', error);
    }
    // On success, the root layout's auth redirect takes over automatically.
  };

  const handleGoogleSignIn = async () => {
    setIsOAuthSubmitting(true);
    const { error } = await signInWithOAuth('google');
    setIsOAuthSubmitting(false);
    if (error) {
      Alert.alert('Sign in failed', error);
    }
  };

  return (
    <AuthSheet onClose={handleClose}>
      {(close) => (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.headerRow}>
            <Text style={styles.logo}>VESTA</Text>
            <TouchableOpacity style={styles.closeButton} onPress={close} activeOpacity={0.8}>
              <Ionicons name="close" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.subtitle}>Sign in to pick up your wardrobe where you left off.</Text>

          <AuthTextField
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            keyboardType="email-address"
            textContentType="emailAddress"
          />
          <AuthTextField
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            secureTextEntry
            textContentType="password"
          />

          <TouchableOpacity
            style={[styles.primaryButton, isSubmitting && styles.primaryButtonDisabled]}
            onPress={handleSignIn}
            disabled={isSubmitting}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryButtonText}>{isSubmitting ? 'Signing in…' : 'Sign In'}</Text>
          </TouchableOpacity>

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerLabel}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          <OAuthButton provider="google" onPress={handleGoogleSignIn} disabled={isOAuthSubmitting} />

          <TouchableOpacity style={styles.linkRow} onPress={() => router.replace('/sign-up')}>
            <Text style={styles.linkText}>
              Don't have an account? <Text style={styles.linkTextAccent}>Sign up</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      )}
    </AuthSheet>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    scroll: {
      // Without this, the ScrollView sizes itself to its content instead of
      // the space AuthSheet actually gives it, so it never becomes
      // scrollable — the parent's maxHeight would just silently clip the
      // overflow instead of letting it be scrolled into view.
      flexGrow: 0,
      flexShrink: 1,
    },
    content: {
      padding: 28,
      paddingTop: 4,
      gap: 14,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 4,
    },
    closeButton: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.card,
    },
    logo: {
      fontFamily: 'Azonix',
      fontSize: 20,
      color: colors.primary,
    },
    title: {
      fontSize: 26,
      fontWeight: '700',
      color: colors.text,
    },
    subtitle: {
      fontSize: 14,
      color: colors.textMuted,
      marginBottom: 12,
    },
    primaryButton: {
      backgroundColor: colors.primary,
      paddingVertical: 15,
      borderRadius: 30,
      alignItems: 'center',
      marginTop: 8,
    },
    primaryButtonDisabled: {
      opacity: 0.6,
    },
    primaryButtonText: {
      color: colors.white,
      fontSize: 15,
      fontWeight: '600',
    },
    dividerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginVertical: 4,
    },
    dividerLine: {
      flex: 1,
      height: 1,
      backgroundColor: colors.border,
    },
    dividerLabel: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.textMuted,
      textTransform: 'uppercase',
    },
    linkRow: {
      alignItems: 'center',
      marginTop: 8,
    },
    linkText: {
      fontSize: 14,
      color: colors.textMuted,
    },
    linkTextAccent: {
      color: colors.accent,
      fontWeight: '600',
    },
  });
