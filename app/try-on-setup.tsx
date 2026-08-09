import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActionSheetIOS,
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SkeletonImage } from '../components/SkeletonImage';
import { ThemeColors } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';
import {
  BodyPhoto,
  BodyPhotoSlot,
  useBodyPhotos,
  useDeleteBodyPhoto,
  useUploadBodyPhoto,
} from '../hooks/useBodyPhotos';

const SLOTS: { key: BodyPhotoSlot; label: string; required: boolean; hint: string }[] = [
  { key: 'front', label: 'Front', required: true, hint: 'Face the camera, arms relaxed at your sides.' },
  { key: 'side', label: 'Side', required: false, hint: 'Turn 90°, so your profile is visible.' },
  { key: 'back', label: 'Back', required: false, hint: 'Face away from the camera.' },
];

export default function TryOnSetupScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const { data: photos, isLoading: photosLoading } = useBodyPhotos();
  const uploadPhoto = useUploadBodyPhoto();
  const deletePhoto = useDeleteBodyPhoto();

  const [pendingSlot, setPendingSlot] = useState<BodyPhotoSlot | null>(null);

  const pickFor = async (slot: BodyPhotoSlot, source: 'camera' | 'library') => {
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

    setPendingSlot(slot);
    try {
      await uploadPhoto.mutateAsync({ slot, imageUri: result.assets[0].uri });
    } catch (error) {
      Alert.alert('Upload failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setPendingSlot(null);
    }
  };

  const removePhoto = (slot: BodyPhotoSlot, existing: BodyPhoto) => {
    deletePhoto.mutate(
      { slot, storagePath: existing.storagePath },
      {
        onError: (error) => {
          Alert.alert('Could not remove', error instanceof Error ? error.message : 'Please try again.');
        },
      }
    );
  };

  const handleSlotPress = (slot: BodyPhotoSlot, existing: BodyPhoto | null) => {
    const label = SLOTS.find((s) => s.key === slot)?.label ?? '';
    const options = existing
      ? ['Take Photo', 'Choose from Library', 'Remove Photo', 'Cancel']
      : ['Take Photo', 'Choose from Library', 'Cancel'];
    const cancelButtonIndex = options.length - 1;
    const destructiveButtonIndex = existing ? options.length - 2 : undefined;

    const handleChoice = (choice: string) => {
      if (choice === 'Take Photo') pickFor(slot, 'camera');
      else if (choice === 'Choose from Library') pickFor(slot, 'library');
      else if (choice === 'Remove Photo' && existing) removePhoto(slot, existing);
    };

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options, cancelButtonIndex, destructiveButtonIndex, title: label },
        (index) => handleChoice(options[index])
      );
    } else {
      Alert.alert(
        label,
        undefined,
        options.map((text) => ({
          text,
          style: text === 'Cancel' ? 'cancel' : text === 'Remove Photo' ? 'destructive' : 'default',
          onPress: () => handleChoice(text),
        }))
      );
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconButton} onPress={() => router.back()} activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Try-On Setup</Text>
        <View style={styles.iconButton} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Body Photos</Text>
          <Text style={styles.sectionSubtitle}>
            Add a few full-body photos so VESTA can show how clothes look on you. A front photo is
            required — side and back are optional but improve accuracy.
          </Text>

          {photosLoading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : (
            <View style={styles.list}>
              {SLOTS.map((slot) => {
                const existing = photos?.[slot.key] ?? null;
                const isBusy = pendingSlot === slot.key;
                return (
                  <TouchableOpacity
                    key={slot.key}
                    style={styles.row}
                    activeOpacity={0.85}
                    disabled={isBusy}
                    onPress={() => handleSlotPress(slot.key, existing)}
                  >
                    <View style={styles.thumbWrap}>
                      {existing ? (
                        <SkeletonImage source={{ uri: existing.signedUrl }} style={styles.thumb} />
                      ) : (
                        <View style={[styles.thumb, styles.thumbEmpty]}>
                          <Ionicons name="camera-outline" size={22} color={colors.textMuted} />
                        </View>
                      )}
                      {isBusy && (
                        <View style={styles.thumbOverlay}>
                          <ActivityIndicator color={colors.white} />
                        </View>
                      )}
                    </View>
                    <View style={styles.rowBody}>
                      <Text style={styles.rowTitle}>
                        {slot.label}
                        {slot.required && <Text style={styles.required}> · required</Text>}
                      </Text>
                      <Text style={styles.rowHint} numberOfLines={2}>
                        {existing ? 'Tap to retake or remove' : slot.hint}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingTop: 8,
      paddingBottom: 14,
    },
    iconButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.card,
    },
    headerTitle: {
      fontSize: 17,
      fontWeight: '700',
      color: colors.text,
    },
    content: {
      paddingHorizontal: 20,
      paddingBottom: 40,
    },
    section: {
      gap: 4,
    },
    sectionTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.text,
    },
    sectionSubtitle: {
      fontSize: 13,
      lineHeight: 19,
      color: colors.textMuted,
      marginBottom: 16,
    },
    loadingWrap: {
      paddingVertical: 30,
      alignItems: 'center',
      justifyContent: 'center',
    },
    list: {
      gap: 12,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      backgroundColor: colors.card,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 12,
    },
    thumbWrap: {
      width: 60,
      height: 60,
    },
    thumb: {
      width: 60,
      height: 60,
      borderRadius: 14,
    },
    thumbEmpty: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.accentSoft,
    },
    thumbOverlay: {
      ...StyleSheet.absoluteFillObject,
      borderRadius: 14,
      backgroundColor: 'rgba(11, 69, 68, 0.55)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    rowBody: {
      flex: 1,
      gap: 3,
    },
    rowTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.text,
    },
    required: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.textMuted,
    },
    rowHint: {
      fontSize: 12,
      color: colors.textMuted,
      lineHeight: 16,
    },
  });
