import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useCallback, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '../../components/ScreenHeader';
import { WardrobeRail } from '../../components/WardrobeRail';
import { ThemeColors } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';

const CATEGORIES: { name: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { name: 'Tops', icon: 'shirt-outline' },
  { name: 'Bottoms', icon: 'body-outline' },
  { name: 'Dresses', icon: 'woman-outline' },
  { name: 'Outerwear', icon: 'snow-outline' },
  { name: 'Shoes', icon: 'footsteps-outline' },
  { name: 'Accessories', icon: 'watch-outline' },
];

export default function WardrobeScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setTimeout(() => {
      setRefreshing(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }, 1200);
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title="Wardrobe" />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <View style={styles.hero}>
          <View style={styles.heroIcon}>
            <Ionicons name="briefcase-outline" size={30} color={colors.white} />
          </View>
          <Text style={styles.heroTitle}>Your Wardrobe</Text>
          <Text style={styles.heroSubtitle}>Every outfit you own, with you wherever you go.</Text>
        </View>

        <Text style={styles.sectionTitle}>Your Rack</Text>
        <WardrobeRail hangerCount={10} style={styles.rail} />

        <Text style={styles.sectionTitle}>Categories</Text>
        <View style={styles.grid}>
          {CATEGORIES.map((category, i) => (
            <View key={category.name} style={styles.card}>
              <View
                style={[
                  styles.cardIcon,
                  { backgroundColor: i % 2 === 0 ? colors.secondary : colors.accentSoft },
                ]}
              >
                <Ionicons name={category.icon} size={22} color={colors.primary} />
              </View>
              <Text style={styles.cardLabel}>{category.name}</Text>
            </View>
          ))}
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
    content: {
      padding: 20,
      paddingBottom: 130,
    },
    hero: {
      alignItems: 'center',
      marginBottom: 32,
      paddingTop: 8,
    },
    heroIcon: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },
    heroTitle: {
      fontSize: 22,
      fontWeight: '700',
      color: colors.text,
      marginBottom: 4,
    },
    heroSubtitle: {
      fontSize: 14,
      color: colors.textMuted,
      textAlign: 'center',
      paddingHorizontal: 24,
    },
    sectionTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.textMuted,
      marginBottom: 12,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
    },
    rail: {
      marginBottom: 28,
      marginHorizontal: -20,
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
    },
    card: {
      width: '47%',
      backgroundColor: colors.background,
      borderRadius: 20,
      paddingVertical: 22,
      alignItems: 'center',
      gap: 10,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: '#000',
      shadowOpacity: 0.05,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 4 },
      elevation: 2,
    },
    cardIcon: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardLabel: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
    },
  });
