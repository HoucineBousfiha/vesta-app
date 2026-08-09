import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeColors } from '../../constants/theme';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useUploadBodyPhoto } from '../../hooks/useBodyPhotos';

export default function OnboardingBodyPhotoScreen() {
  const router = useRouter();
  const { clearJustSignedUp } = useAuth();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const uploadPhoto = useUploadBodyPhoto();

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    // Consume the flag here, not in the redirect effect that reads it
    // (app/_layout.tsx) — see the comment there for why clearing it earlier
    // caused a same-tick bounce back to Home. By the time this screen has
    // mounted, the navigation has already succeeded, so this is safe.
    clearJustSignedUp();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Entering the app for the first time always lands on Home, whether the
  // user uploaded a photo, skipped, or backed out of this screen entirely.
  const finish = () => router.replace('/');

  const pick = async (source: 'camera' | 'library') => {
    const permission =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permission.status !== 'granted') {
      Alert.alert(
        'Permission needed',
        `Allow VESTA to access your ${source === 'camera' ? 'camera' : 'photos'} to add this picture.`
      );
      return;
    }

    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 0.85 })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            quality: 0.85,
          });
    if (result.canceled) return;
    setImageUri(result.assets[0].uri);
  };

  const handleContinue = async () => {
    if (!imageUri) {
      finish();
      return;
    }
    setIsSaving(true);
    try {
      await uploadPhoto.mutateAsync({ slot: 'front', imageUri });
      finish();
    } catch (error) {
      setIsSaving(false);
      Alert.alert('Upload failed', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.logo}>VESTA</Text>

      <View style={styles.body}>
        <Text style={styles.title}>Add a body photo</Text>
        <Text style={styles.subtitle}>
          So VESTA can show how clothes actually look on you. This is completely optional — you can
          always add or change it later from your profile.
        </Text>

        <View style={styles.previewWrap}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="cover" />
          ) : (
            <View style={styles.previewEmpty}>
              <Ionicons name="body-outline" size={40} color={colors.textMuted} />
              <Text style={styles.previewEmptyText}>Front-facing, arms relaxed</Text>
            </View>
          )}
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.secondaryButton} onPress={() => pick('camera')} activeOpacity={0.85}>
            <Ionicons name="camera-outline" size={18} color={colors.text} />
            <Text style={styles.secondaryButtonText}>Take Photo</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryButton} onPress={() => pick('library')} activeOpacity={0.85}>
            <Ionicons name="image-outline" size={18} color={colors.text} />
            <Text style={styles.secondaryButtonText}>{imageUri ? 'Change Photo' : 'Choose Photo'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.primaryButton, isSaving && styles.primaryButtonDisabled]}
          onPress={handleContinue}
          disabled={isSaving}
          activeOpacity={0.85}
        >
          {isSaving ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.primaryButtonText}>{imageUri ? 'Continue' : 'Skip for now'}</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      paddingHorizontal: 28,
    },
    logo: {
      fontFamily: 'Azonix',
      fontSize: 20,
      color: colors.primary,
      marginTop: 8,
    },
    body: {
      flex: 1,
      justifyContent: 'center',
      gap: 20,
    },
    title: {
      fontSize: 26,
      fontWeight: '700',
      color: colors.text,
    },
    subtitle: {
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
      marginTop: -12,
    },
    previewWrap: {
      alignSelf: 'center',
      width: 200,
      height: 260,
      borderRadius: 24,
      overflow: 'hidden',
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },
    previewImage: {
      width: '100%',
      height: '100%',
    },
    previewEmpty: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      paddingHorizontal: 20,
    },
    previewEmptyText: {
      fontSize: 12,
      color: colors.textMuted,
      textAlign: 'center',
    },
    actionsRow: {
      flexDirection: 'row',
      gap: 12,
      justifyContent: 'center',
    },
    secondaryButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.accentSoft,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 24,
    },
    secondaryButtonText: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.text,
    },
    footer: {
      paddingBottom: 24,
    },
    primaryButton: {
      backgroundColor: colors.primary,
      paddingVertical: 16,
      borderRadius: 30,
      alignItems: 'center',
    },
    primaryButtonDisabled: {
      opacity: 0.6,
    },
    primaryButtonText: {
      color: colors.white,
      fontSize: 15,
      fontWeight: '600',
    },
  });
