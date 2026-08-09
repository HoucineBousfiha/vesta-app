import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SkeletonImage } from '../components/SkeletonImage';
import { ThemeColors } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useBodyPhotos } from '../hooks/useBodyPhotos';
import { useProfile, useUpdateProfile } from '../hooks/useProfile';
import { useTryOnHistory } from '../hooks/useTryOnHistory';

export default function ProfileScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const { data: profile } = useProfile();
  const updateProfile = useUpdateProfile();
  const { data: photos, isLoading: photosLoading } = useBodyPhotos();
  const { data: historyItems, isLoading: historyLoading } = useTryOnHistory();

  const email = session?.user.email ?? '';
  const displayName = profile?.display_name || email || 'Guest';
  const initial = (profile?.display_name || email || 'G').charAt(0).toUpperCase();

  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');

  const startEditingName = () => {
    setNameDraft(profile?.display_name ?? '');
    setIsEditingName(true);
  };

  const saveName = () => {
    const trimmed = nameDraft.trim();
    if (!trimmed || trimmed === profile?.display_name) {
      setIsEditingName(false);
      return;
    }
    updateProfile.mutate(
      { display_name: trimmed },
      {
        onSuccess: () => setIsEditingName(false),
        onError: (error) => {
          Alert.alert('Could not update name', error instanceof Error ? error.message : 'Please try again.');
        },
      }
    );
  };

  const photoCount = photos ? [photos.front, photos.side, photos.back].filter(Boolean).length : 0;
  const setupSubtitle = photosLoading
    ? 'Loading…'
    : photos?.front
      ? `${photoCount} of 3 photos added`
      : 'Add a front photo to use Try On';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconButton} onPress={() => router.back()} activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <View style={styles.iconButton} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.userCard}>
          {profile?.avatar_url ? (
            <SkeletonImage source={{ uri: profile.avatar_url }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarInitial}>{initial}</Text>
            </View>
          )}

          <View style={styles.userInfo}>
            {isEditingName ? (
              <View style={styles.nameEditRow}>
                <TextInput
                  style={styles.nameInput}
                  value={nameDraft}
                  onChangeText={setNameDraft}
                  placeholder="Your name"
                  placeholderTextColor={colors.textMuted}
                  autoFocus
                  onSubmitEditing={saveName}
                  returnKeyType="done"
                />
                <TouchableOpacity
                  style={styles.nameEditButton}
                  onPress={saveName}
                  disabled={updateProfile.isPending}
                  hitSlop={8}
                >
                  {updateProfile.isPending ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Ionicons name="checkmark" size={18} color={colors.primary} />
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.nameEditButton}
                  onPress={() => setIsEditingName(false)}
                  hitSlop={8}
                >
                  <Ionicons name="close" size={18} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.nameRow} activeOpacity={0.7} onPress={startEditingName}>
                <Text style={styles.userName} numberOfLines={1}>
                  {displayName}
                </Text>
                <Ionicons name="pencil" size={13} color={colors.textMuted} />
              </TouchableOpacity>
            )}
            <Text style={styles.userMeta} numberOfLines={1}>
              {email}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Try-On Setup</Text>
          <Text style={styles.sectionSubtitle}>
            Manage the body photos VESTA uses to show how clothes look on you.
          </Text>

          <TouchableOpacity
            style={styles.row}
            activeOpacity={0.85}
            onPress={() => router.push('/try-on-setup')}
          >
            <View style={[styles.thumb, styles.thumbEmpty]}>
              <Ionicons name="body-outline" size={22} color={colors.textMuted} />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>Body Photos</Text>
              <Text style={styles.rowHint}>{setupSubtitle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        <View style={[styles.section, styles.sectionSpaced]}>
          <Text style={styles.sectionTitle}>Try-On History</Text>
          <Text style={styles.sectionSubtitle}>
            Every look you've generated with AI Try On, saved automatically.
          </Text>

          <TouchableOpacity
            style={styles.row}
            activeOpacity={0.85}
            onPress={() => router.push('/try-on-history')}
          >
            <View style={[styles.thumb, styles.thumbEmpty]}>
              <Ionicons name="time-outline" size={22} color={colors.textMuted} />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>View History</Text>
              <Text style={styles.rowHint}>
                {historyLoading
                  ? 'Loading…'
                  : `${historyItems?.length ?? 0} look${historyItems?.length === 1 ? '' : 's'} saved`}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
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
    userCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      backgroundColor: colors.card,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
      marginBottom: 28,
    },
    avatarImage: {
      width: 56,
      height: 56,
      borderRadius: 28,
    },
    avatarFallback: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarInitial: {
      color: colors.white,
      fontSize: 20,
      fontWeight: '700',
    },
    userInfo: {
      flex: 1,
      gap: 3,
    },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    userName: {
      fontSize: 17,
      fontWeight: '700',
      color: colors.text,
      flexShrink: 1,
    },
    userMeta: {
      fontSize: 13,
      color: colors.textMuted,
    },
    nameEditRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    nameInput: {
      flex: 1,
      fontSize: 16,
      fontWeight: '700',
      color: colors.text,
      paddingVertical: 2,
      borderBottomWidth: 1,
      borderBottomColor: colors.accent,
    },
    nameEditButton: {
      width: 26,
      height: 26,
      alignItems: 'center',
      justifyContent: 'center',
    },
    section: {
      gap: 4,
    },
    sectionSpaced: {
      marginTop: 28,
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
    rowBody: {
      flex: 1,
      gap: 3,
    },
    rowTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.text,
    },
    rowHint: {
      fontSize: 12,
      color: colors.textMuted,
      lineHeight: 16,
    },
  });
