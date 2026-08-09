import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';

import { ThemeColors } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';

const PROVIDER_META = {
  google: { icon: 'logo-google' as const, label: 'Continue with Google' },
  apple: { icon: 'logo-apple' as const, label: 'Continue with Apple' },
};

export function OAuthButton({
  provider,
  onPress,
  disabled,
}: {
  provider: keyof typeof PROVIDER_META;
  onPress: () => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const meta = PROVIDER_META[provider];

  return (
    <TouchableOpacity
      style={[styles.button, disabled && styles.buttonDisabled]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.85}
    >
      <Ionicons name={meta.icon} size={18} color={colors.text} />
      <Text style={styles.label}>{meta.label}</Text>
    </TouchableOpacity>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 30,
      paddingVertical: 14,
      backgroundColor: colors.card,
    },
    buttonDisabled: {
      opacity: 0.6,
    },
    label: {
      fontSize: 15,
      fontWeight: '600',
      color: colors.text,
    },
  });
