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

export default function SignUpScreen() {
  const router = useRouter();
  const { signUpWithPassword, signInWithOAuth } = useAuth();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOAuthSubmitting, setIsOAuthSubmitting] = useState(false);

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const handleSignUp = async () => {
    if (!displayName.trim() || !email.trim() || !password) {
      Alert.alert('Missing info', 'Fill in your name, email, and password to continue.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Password too short', 'Use at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert("Passwords don't match", 'Double-check your password and try again.');
      return;
    }

    setIsSubmitting(true);
    const { error, needsEmailConfirmation } = await signUpWithPassword(
      email.trim(),
      password,
      displayName.trim()
    );
    setIsSubmitting(false);

    if (error) {
      Alert.alert('Sign up failed', error);
      return;
    }
    if (needsEmailConfirmation) {
      Alert.alert(
        'Check your email',
        "We sent you a confirmation link. Once you've confirmed, come back and sign in.",
        [{ text: 'OK', onPress: () => router.replace('/sign-in') }]
      );
    }
    // If a session was created immediately (no email confirmation required),
    // the root layout's auth redirect takes over automatically — and, because
    // signUpWithPassword() marked justSignedUp, sends this brand-new account
    // to the body-photo onboarding step instead of straight to Home.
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
          <Text style={styles.title}>Create your account</Text>
          <Text style={styles.subtitle}>Your wardrobe, synced and ready wherever you go.</Text>

          <AuthTextField
            label="Name"
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Jordan Casey"
            autoCapitalize="words"
            textContentType="name"
          />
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
            placeholder="At least 6 characters"
            secureTextEntry
            textContentType="newPassword"
          />
          <AuthTextField
            label="Confirm password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="••••••••"
            secureTextEntry
            textContentType="newPassword"
          />

          <TouchableOpacity
            style={[styles.primaryButton, isSubmitting && styles.primaryButtonDisabled]}
            onPress={handleSignUp}
            disabled={isSubmitting}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryButtonText}>
              {isSubmitting ? 'Creating account…' : 'Create Account'}
            </Text>
          </TouchableOpacity>

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerLabel}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          <OAuthButton provider="google" onPress={handleGoogleSignIn} disabled={isOAuthSubmitting} />

          <TouchableOpacity style={styles.linkRow} onPress={() => router.replace('/sign-in')}>
            <Text style={styles.linkText}>
              Already have an account? <Text style={styles.linkTextAccent}>Sign in</Text>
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
