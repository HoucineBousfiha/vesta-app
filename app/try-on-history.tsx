import { Ionicons } from '@expo/vector-icons';
import { GlassView } from 'expo-glass-effect';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SkeletonImage } from '../components/SkeletonImage';
import { ThemeColors } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';
import { useCreatePost } from '../hooks/usePosts';
import { TryOnHistoryItem, useDeleteTryOnResult, useTryOnHistory } from '../hooks/useTryOnHistory';
import { timeAgo } from '../lib/timeAgo';

const IS_IOS = Platform.OS === 'ios';
const COLUMNS = 3;
const GRID_GAP = 8;
const GRID_PADDING = 20;

export default function TryOnHistoryScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { width } = useWindowDimensions();

  const { data: items, isLoading, error } = useTryOnHistory();
  const deleteResult = useDeleteTryOnResult();
  const createPost = useCreatePost();

  const [selected, setSelected] = useState<TryOnHistoryItem | null>(null);

  const thumbSize = (width - GRID_PADDING * 2 - GRID_GAP * (COLUMNS - 1)) / COLUMNS;

  const handlePost = (item: TryOnHistoryItem) => {
    createPost.mutate(item.signedUrl, {
      onSuccess: () => {
        setSelected(null);
        router.replace('/explore');
      },
      onError: (err) => Alert.alert('Could not post', err instanceof Error ? err.message : 'Please try again.'),
    });
  };

  const handleDelete = (item: TryOnHistoryItem) => {
    Alert.alert('Delete this look?', 'This removes it from your history. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteResult.mutate(
            { id: item.id, storagePath: item.storagePath },
            {
              onSuccess: () => setSelected(null),
              onError: (err) =>
                Alert.alert('Could not delete', err instanceof Error ? err.message : 'Please try again.'),
            }
          );
        },
      },
    ]);
  };

  const isBusy = createPost.isPending || deleteResult.isPending;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.iconButton} onPress={() => router.back()} activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Try-On History</Text>
        <View style={styles.iconButton} />
      </View>

      {isLoading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : error ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Couldn't load your history</Text>
          <Text style={styles.emptySubtitle}>
            {error instanceof Error ? error.message : 'Please try again.'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={items ?? []}
          keyExtractor={(item) => item.id}
          numColumns={COLUMNS}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={styles.gridRow}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.thumbWrap, { width: thumbSize, height: thumbSize }]}
              activeOpacity={0.85}
              onPress={() => setSelected(item)}
            >
              <SkeletonImage source={{ uri: item.signedUrl }} style={styles.thumb} />
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Ionicons name="time-outline" size={30} color={colors.white} />
              </View>
              <Text style={styles.emptyTitle}>No try-ons yet</Text>
              <Text style={styles.emptySubtitle}>Looks you generate in Try On will show up here.</Text>
            </View>
          }
        />
      )}

      {selected && (
        <View style={styles.viewerOverlay}>
          <SkeletonImage source={{ uri: selected.signedUrl }} style={StyleSheet.absoluteFill} resizeMode="contain" />

          <TouchableOpacity
            style={styles.viewerClose}
            onPress={() => setSelected(null)}
            activeOpacity={0.8}
            disabled={isBusy}
          >
            {IS_IOS ? (
              <GlassView
                style={styles.viewerIconGlass}
                glassEffectStyle="regular"
                tintColor={colors.primary}
                isInteractive
              >
                <Ionicons name="close" size={22} color={colors.white} />
              </GlassView>
            ) : (
              <View style={styles.viewerIconFlat}>
                <Ionicons name="close" size={22} color={colors.white} />
              </View>
            )}
          </TouchableOpacity>

          <View style={styles.viewerDateWrap} pointerEvents="none">
            {IS_IOS ? (
              <GlassView style={styles.viewerDatePillShape} glassEffectStyle="clear">
                <Text style={styles.viewerDateText}>{timeAgo(selected.createdAt)}</Text>
              </GlassView>
            ) : (
              <View style={[styles.viewerDatePillShape, styles.viewerDatePillFlat]}>
                <Text style={styles.viewerDateText}>{timeAgo(selected.createdAt)}</Text>
              </View>
            )}
          </View>

          <View style={styles.viewerActions}>
            <TouchableOpacity
              style={styles.viewerDeleteButton}
              onPress={() => handleDelete(selected)}
              disabled={isBusy}
              activeOpacity={0.85}
            >
              {IS_IOS ? (
                <GlassView
                  style={styles.viewerIconGlass}
                  glassEffectStyle="regular"
                  tintColor={colors.primary}
                  isInteractive
                >
                  {deleteResult.isPending ? (
                    <ActivityIndicator color={colors.white} />
                  ) : (
                    <Ionicons name="trash-outline" size={20} color={colors.white} />
                  )}
                </GlassView>
              ) : (
                <View style={styles.viewerIconFlat}>
                  {deleteResult.isPending ? (
                    <ActivityIndicator color={colors.white} />
                  ) : (
                    <Ionicons name="trash-outline" size={20} color={colors.white} />
                  )}
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.viewerPostButton}
              onPress={() => handlePost(selected)}
              disabled={isBusy}
              activeOpacity={0.85}
            >
              {IS_IOS ? (
                <GlassView
                  style={styles.viewerPostGlass}
                  glassEffectStyle="regular"
                  tintColor={colors.accent}
                  isInteractive
                >
                  {createPost.isPending ? (
                    <ActivityIndicator color={colors.white} />
                  ) : (
                    <Text style={styles.viewerPostButtonText}>Post</Text>
                  )}
                </GlassView>
              ) : (
                <View style={styles.viewerPostFlat}>
                  {createPost.isPending ? (
                    <ActivityIndicator color={colors.white} />
                  ) : (
                    <Text style={styles.viewerPostButtonText}>Post</Text>
                  )}
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}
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
    loadingWrap: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    grid: {
      paddingHorizontal: GRID_PADDING,
      paddingBottom: 40,
      gap: GRID_GAP,
      flexGrow: 1,
    },
    gridRow: {
      gap: GRID_GAP,
    },
    thumbWrap: {
      borderRadius: 14,
      overflow: 'hidden',
      backgroundColor: colors.card,
    },
    thumb: {
      width: '100%',
      height: '100%',
    },
    empty: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingTop: 60,
      paddingHorizontal: 24,
    },
    emptyIcon: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: colors.secondary,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
    },
    emptyTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: colors.text,
      marginBottom: 6,
      textAlign: 'center',
    },
    emptySubtitle: {
      fontSize: 14,
      color: colors.textMuted,
      textAlign: 'center',
    },
    viewerOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: '#000',
    },
    // Wrapper carries only position/size — no radius/overflow here, that
    // lives on the glass/flat "fill" style below, per the minimal-GlassView
    // rule in CLAUDE.md (no aspectRatio/overflow on the wrapping shell).
    viewerClose: {
      position: 'absolute',
      top: 16,
      left: 20,
      width: 40,
      height: 40,
    },
    viewerDeleteButton: {
      width: 40,
      height: 40,
    },
    viewerIconGlass: {
      flex: 1,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    viewerIconFlat: {
      flex: 1,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255,255,255,0.16)',
    },
    viewerDateWrap: {
      position: 'absolute',
      top: 16,
      alignSelf: 'center',
    },
    viewerDatePillShape: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 16,
    },
    viewerDatePillFlat: {
      backgroundColor: 'rgba(0,0,0,0.5)',
    },
    viewerDateText: {
      color: colors.white,
      fontSize: 13,
      fontWeight: '600',
    },
    viewerActions: {
      position: 'absolute',
      left: 20,
      right: 20,
      bottom: 40,
      flexDirection: 'row',
      gap: 12,
    },
    viewerPostButton: {
      flex: 1,
      height: 48,
    },
    viewerPostGlass: {
      flex: 1,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },
    viewerPostFlat: {
      flex: 1,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.accent,
    },
    viewerPostButtonText: {
      color: colors.white,
      fontSize: 15,
      fontWeight: '600',
    },
  });
