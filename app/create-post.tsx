import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeColors } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';
import { useCreatePost } from '../hooks/usePosts';

export default function CreatePostScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const createPost = useCreatePost();

  const [imageUri, setImageUri] = useState<string | null>(null);
  const hasOpenedPicker = useRef(false);

  const close = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/explore');
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Photos access needed', 'Allow VESTA to access your photos to share a post.');
      close();
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.85,
    });
    if (result.canceled) {
      close();
      return;
    }
    setImageUri(result.assets[0].uri);
  };

  useEffect(() => {
    // Tapping "create post" should go straight to the system picker — no
    // intermediate "choose a photo" placeholder screen.
    if (!hasOpenedPicker.current) {
      hasOpenedPicker.current = true;
      pickImage();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePost = async () => {
    if (!imageUri) return;
    try {
      await createPost.mutateAsync(imageUri);
      close();
    } catch (error) {
      Alert.alert('Could not post', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <TouchableOpacity style={styles.closeButton} onPress={close} activeOpacity={0.8}>
          <Ionicons name="close" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>New Post</Text>
        <View style={styles.closeButton} />
      </View>

      {imageUri ? (
        <>
          <View style={styles.previewWrap}>
            <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="cover" />
          </View>
          <View style={[styles.actions, { paddingBottom: insets.bottom + 16 }]}>
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={pickImage}
              disabled={createPost.isPending}
              activeOpacity={0.85}
            >
              <Text style={styles.secondaryButtonText}>Change Photo</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.primaryButton, createPost.isPending && styles.primaryButtonDisabled]}
              onPress={handlePost}
              disabled={createPost.isPending}
              activeOpacity={0.85}
            >
              {createPost.isPending ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.primaryButtonText}>Post</Text>
              )}
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={colors.primary} />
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
    closeButton: {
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
    previewWrap: {
      flex: 1,
      marginHorizontal: 20,
      marginBottom: 16,
      borderRadius: 20,
      overflow: 'hidden',
      backgroundColor: colors.card,
    },
    previewImage: {
      width: '100%',
      height: '100%',
    },
    loadingWrap: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    actions: {
      flexDirection: 'row',
      gap: 12,
      paddingHorizontal: 20,
    },
    secondaryButton: {
      flex: 1,
      paddingVertical: 15,
      borderRadius: 30,
      alignItems: 'center',
      backgroundColor: colors.accentSoft,
    },
    secondaryButtonText: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '600',
    },
    primaryButton: {
      flex: 1,
      paddingVertical: 15,
      borderRadius: 30,
      alignItems: 'center',
      backgroundColor: colors.primary,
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
