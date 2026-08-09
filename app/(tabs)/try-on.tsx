import { Ionicons } from '@expo/vector-icons';
import { CameraType, CameraView, FlashMode, useCameraPermissions } from 'expo-camera';
import { GlassView } from 'expo-glass-effect';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  GestureResponderEvent,
  LayoutChangeEvent,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SkeletonImage } from '../../components/SkeletonImage';
import { ThemeColors } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';
import { useBodyPhotos } from '../../hooks/useBodyPhotos';
import { useCreatePost } from '../../hooks/usePosts';
import { useGenerateTryOn } from '../../hooks/useTryOn';
import { useTryOnHistory } from '../../hooks/useTryOnHistory';

const IS_IOS = Platform.OS === 'ios';

function touchDistance(touches: GestureResponderEvent['nativeEvent']['touches']) {
  const [a, b] = touches;
  return Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
}

function hexToRgbString(hex: string): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

function GlassIconButton({
  icon,
  label,
  onPress,
  size = 44,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label?: string;
  onPress: () => void;
  size?: number;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <TouchableOpacity style={styles.iconButtonWrap} onPress={onPress} activeOpacity={0.8}>
      {IS_IOS ? (
        <GlassView
          style={[styles.iconButtonFill, { width: size, height: size, borderRadius: size / 2 }]}
          glassEffectStyle="regular"
          tintColor={colors.primary}
          isInteractive
        >
          <Ionicons name={icon} size={20} color={colors.white} />
        </GlassView>
      ) : (
        <View style={[styles.iconButtonFlat, { width: size, height: size, borderRadius: size / 2 }]}>
          <Ionicons name={icon} size={20} color={colors.white} />
        </View>
      )}
      {label ? <Text style={styles.iconButtonLabel}>{label}</Text> : null}
    </TouchableOpacity>
  );
}

export default function TryOnScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const cameraRef = useRef<CameraView>(null);
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const { data: bodyPhotos } = useBodyPhotos();
  const generateTryOn = useGenerateTryOn();
  const createPost = useCreatePost();

  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [flash, setFlash] = useState<FlashMode>('off');
  const [isCapturing, setIsCapturing] = useState(false);
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [resultUri, setResultUri] = useState<string | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [zoom, setZoom] = useState(0);
  const [panelHeight, setPanelHeight] = useState(0);
  const [itemsHeight, setItemsHeight] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);

  const pinchStartDistance = useRef<number | null>(null);
  const pinchStartZoom = useRef(0);
  const expandAnim = useRef(new Animated.Value(0)).current;

  const comingSoon = (feature: string) =>
    Alert.alert('Coming soon', `${feature} will be available in a future update.`);

  const handlePinchMove = (event: GestureResponderEvent) => {
    const { touches } = event.nativeEvent;
    if (touches.length < 2) return;
    const distance = touchDistance(touches);
    if (pinchStartDistance.current === null) {
      pinchStartDistance.current = distance;
      pinchStartZoom.current = zoom;
      return;
    }
    const scale = distance / pinchStartDistance.current;
    const next = pinchStartZoom.current + (scale - 1) * 0.6;
    setZoom(Math.min(1, Math.max(0, next)));
  };

  const handlePinchEnd = () => {
    pinchStartDistance.current = null;
  };

  const handlePanelLayout = (event: LayoutChangeEvent) => {
    if (!isExpanded) setPanelHeight(event.nativeEvent.layout.height);
  };

  const handleItemsLayout = (event: LayoutChangeEvent) => {
    if (!isExpanded) setItemsHeight(event.nativeEvent.layout.height);
  };

  const toggleExpand = () => {
    const next = !isExpanded;
    setIsExpanded(next);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.timing(expandAnim, {
      toValue: next ? 1 : 0,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  };

  const cardTop = expandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [insets.top + 12, 0],
  });
  const cardSide = expandAnim.interpolate({ inputRange: [0, 1], outputRange: [14, 0] });
  const cardRadius = expandAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] });
  const cardBottom = expandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [panelHeight + 14, 0],
  });
  const panelRadius = expandAnim.interpolate({ inputRange: [0, 1], outputRange: [14, 0] });
  const primaryRgb = hexToRgbString(colors.primary);
  const panelBg = expandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [`rgba(${primaryRgb}, 1)`, `rgba(${primaryRgb}, 0)`],
  });
  const itemsOpacity = expandAnim.interpolate({
    inputRange: [0, 0.6, 1],
    outputRange: [1, 0, 0],
  });
  const itemsMaxHeight = expandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [itemsHeight || 120, 0],
  });

  const handleCapture = async () => {
    if (!cameraRef.current || isCapturing) return;
    try {
      setIsCapturing(true);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.85 });
      if (photo) setCapturedUri(photo.uri);
    } catch {
      Alert.alert('Capture failed', 'Please try again.');
    } finally {
      setIsCapturing(false);
    }
  };

  const handlePickFromGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Photos access needed', 'Allow VESTA to access your photos to try on clothes.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.85,
    });
    if (!result.canceled) setCapturedUri(result.assets[0].uri);
  };

  const handleUsePhoto = () => {
    if (!capturedUri) return;
    if (!bodyPhotos?.front) {
      Alert.alert(
        'Add a body photo first',
        'VESTA needs a front body photo of you to show how this item looks on you.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Add Photo', onPress: () => router.push('/try-on-setup') },
        ]
      );
      return;
    }
    generateTryOn.mutate(capturedUri, {
      onSuccess: (result) => setResultUri(result.outputUrl),
      onError: (error) =>
        Alert.alert('Try-on failed', error instanceof Error ? error.message : 'Please try again.'),
    });
  };

  const handleDone = () => {
    setResultUri(null);
    setCapturedUri(null);
    router.push('/');
  };

  const handlePost = () => {
    if (!resultUri) return;
    // useCreatePost()'s upload already works from any fetch-able URI, local
    // or remote (fetch(uri).then(r => r.arrayBuffer())) — the fashn.ai CDN
    // result URL needs no special handling, same path as a gallery pick.
    createPost.mutate(resultUri, {
      onSuccess: () => {
        setResultUri(null);
        setCapturedUri(null);
        router.replace('/explore');
      },
      onError: (error) =>
        Alert.alert('Could not post', error instanceof Error ? error.message : 'Please try again.'),
    });
  };

  if (capturedUri) {
    const isShowingResult = Boolean(resultUri);
    const displayUri = resultUri ?? capturedUri;
    // Pre-generation garment preview: match the live viewfinder's framing
    // (the inset "camera card", not the full screen) unless it was expanded
    // to fullscreen at capture time — see the previewFrame comment below.
    //
    // The generated RESULT is a different case entirely, and deliberately
    // NOT framed/cropped the same way: fashn.ai's output has its own aspect
    // ratio (driven by the body photo, not the phone's camera sensor), and
    // "cover"-cropping it into the inset card was cutting parts of the
    // generated image off — the actual reported bug ("can't see the fully
    // image"). The result always gets the full screen with resizeMode
    // "contain" instead, so the whole image is visible, letterboxed if its
    // aspect ratio doesn't match the screen, never cropped.
    const frameStyle =
      isShowingResult || isExpanded
        ? StyleSheet.absoluteFill
        : [styles.previewFrame, { top: insets.top + 12, bottom: panelHeight + 14 }];
    return (
      <View style={styles.container}>
        <StatusBar hidden />
        <View style={frameStyle}>
          <SkeletonImage
            source={{ uri: displayUri }}
            style={StyleSheet.absoluteFill}
            resizeMode={isShowingResult ? 'contain' : 'cover'}
          />
        </View>

        {generateTryOn.isPending && (
          <View style={styles.generatingOverlay}>
            <ActivityIndicator color={colors.white} size="large" />
            <Text style={styles.generatingText}>Generating your look…</Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.closeButton, { top: insets.top + 8 }]}
          onPress={resultUri ? handleDone : () => setCapturedUri(null)}
          activeOpacity={0.8}
          disabled={generateTryOn.isPending || createPost.isPending}
        >
          <Ionicons name="close" size={22} color={colors.white} />
        </TouchableOpacity>

        <View style={[styles.previewActions, { paddingBottom: insets.bottom + 24 }]}>
          {resultUri ? (
            <>
              <TouchableOpacity
                style={styles.retakeButton}
                onPress={() => setResultUri(null)}
                disabled={createPost.isPending}
              >
                <Text style={styles.retakeButtonText}>Try Again</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.usePhotoButton, createPost.isPending && styles.usePhotoButtonDisabled]}
                onPress={handlePost}
                disabled={createPost.isPending}
              >
                {createPost.isPending ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.usePhotoButtonText}>Post</Text>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity
                style={styles.retakeButton}
                onPress={() => setCapturedUri(null)}
                disabled={generateTryOn.isPending}
              >
                <Text style={styles.retakeButtonText}>Retake</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.usePhotoButton, generateTryOn.isPending && styles.usePhotoButtonDisabled]}
                onPress={handleUsePhoto}
                disabled={generateTryOn.isPending}
              >
                <Text style={styles.usePhotoButtonText}>
                  {generateTryOn.isPending ? 'Generating…' : 'Use Photo'}
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    );
  }

  if (!permission) {
    return (
      <View style={styles.container}>
        <StatusBar hidden />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={[styles.permissionContainer, { paddingTop: insets.top + 16 }]}>
        <StatusBar style="dark" />
        <TouchableOpacity style={styles.permissionClose} onPress={() => router.push('/')}>
          <Ionicons name="close" size={22} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.permissionBody}>
          <View style={styles.permissionIconWrap}>
            <Ionicons name="camera-outline" size={32} color={colors.primary} />
          </View>
          <Text style={styles.permissionTitle}>Camera access needed</Text>
          <Text style={styles.permissionSubtitle}>
            VESTA needs your camera to show clothes on you in real time.
          </Text>
          <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
            <Text style={styles.permissionButtonText}>Grant Camera Access</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar hidden />

      <Animated.View
        style={[
          styles.cameraCard,
          { top: cardTop, left: cardSide, right: cardSide, bottom: cardBottom, borderRadius: cardRadius },
        ]}
      >
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing={facing}
          flash={flash}
          zoom={zoom}
          onCameraReady={() => setIsCameraReady(true)}
        />

        {/* Sits below the buttons in z-order: only intercepts touches for pinch-to-zoom
            on the open preview area, buttons still win hit-testing in their own bounds. */}
        <View
          style={StyleSheet.absoluteFill}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderMove={handlePinchMove}
          onResponderRelease={handlePinchEnd}
          onResponderTerminate={handlePinchEnd}
        />

        {!isCameraReady && (
          <View style={styles.readyOverlay} pointerEvents="none">
            <ActivityIndicator color={colors.white} size="small" />
          </View>
        )}

        <View style={styles.topBar}>
          <GlassIconButton icon="close" onPress={() => router.push('/')} />
          <View style={styles.topBarRight}>
            <GlassIconButton icon="time-outline" onPress={() => router.push('/try-on-history')} />
            <GlassIconButton
              icon={flash === 'off' ? 'flash-off' : 'flash'}
              onPress={() => setFlash((f) => (f === 'off' ? 'on' : 'off'))}
            />
            <GlassIconButton
              icon={isExpanded ? 'contract-outline' : 'expand-outline'}
              onPress={toggleExpand}
            />
          </View>
        </View>

        <View style={styles.sideRail}>
          <GlassIconButton
            icon="camera-reverse-outline"
            label="Rotate"
            onPress={() => {
              setIsCameraReady(false);
              setZoom(0);
              setFacing((f) => (f === 'back' ? 'front' : 'back'));
            }}
          />
          <GlassIconButton
            icon="image-outline"
            label="Background"
            onPress={() => comingSoon('Background swap')}
          />
        </View>
      </Animated.View>

      <Animated.View
        style={[
          styles.panelFlat,
          {
            paddingBottom: insets.bottom + 10,
            borderTopLeftRadius: panelRadius,
            borderTopRightRadius: panelRadius,
            backgroundColor: panelBg,
          },
        ]}
        onLayout={handlePanelLayout}
      >
        <PanelContent
          isCapturing={isCapturing}
          isCameraReady={isCameraReady}
          onCapture={handleCapture}
          onGallery={handlePickFromGallery}
          onHistoryPress={() => router.push('/try-on-history')}
          onOptions={() => comingSoon('Capture settings')}
          itemsAnimatedStyle={{ opacity: itemsOpacity, maxHeight: itemsMaxHeight }}
          onItemsLayout={handleItemsLayout}
        />
      </Animated.View>
    </View>
  );
}

function PanelContent({
  isCapturing,
  isCameraReady,
  onCapture,
  onGallery,
  onHistoryPress,
  onOptions,
  itemsAnimatedStyle,
  onItemsLayout,
}: {
  isCapturing: boolean;
  isCameraReady: boolean;
  onCapture: () => void;
  onGallery: () => void;
  onHistoryPress: () => void;
  onOptions: () => void;
  itemsAnimatedStyle: { opacity: Animated.AnimatedInterpolation<number>; maxHeight: Animated.AnimatedInterpolation<number> };
  onItemsLayout: (event: LayoutChangeEvent) => void;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { data: historyItems } = useTryOnHistory();

  return (
    <>
      <Animated.View style={[styles.itemsSection, itemsAnimatedStyle]} onLayout={onItemsLayout}>
        <View style={styles.itemsHeader}>
          <Text style={styles.itemsTitle}>Try-On History</Text>
          <TouchableOpacity onPress={onHistoryPress}>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        </View>

        {historyItems && historyItems.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.itemsRow}
          >
            {historyItems.map((item) => (
              <TouchableOpacity key={item.id} style={styles.historyThumb} onPress={onHistoryPress}>
                <SkeletonImage source={{ uri: item.signedUrl }} style={styles.historyThumbImage} />
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : (
          <Text style={styles.historyEmptyText}>
            Looks you generate will show up here — try one on to get started.
          </Text>
        )}
      </Animated.View>

      <View style={styles.captureRow}>
        <TouchableOpacity style={styles.smallCircle} onPress={onGallery} activeOpacity={0.8}>
          <Ionicons name="images-outline" size={20} color={colors.white} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.shutterOuter, !isCameraReady && styles.shutterOuterDisabled]}
          onPress={onCapture}
          activeOpacity={0.8}
          disabled={isCapturing || !isCameraReady}
        >
          <View style={styles.shutterInner} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.smallCircle} onPress={onOptions} activeOpacity={0.8}>
          <Ionicons name="options-outline" size={20} color={colors.white} />
        </TouchableOpacity>
      </View>
    </>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.primary,
    },
    cameraCard: {
      position: 'absolute',
      left: 14,
      right: 14,
      borderRadius: 20,
      overflow: 'hidden',
      backgroundColor: '#000',
    },
    // Same left/right/radius as cameraCard's resting (non-expanded) state —
    // deliberately a static (non-animated) style since the captured-photo
    // review screen has no expand/collapse of its own; top/bottom are
    // supplied inline to match the live view's insets.top/panelHeight.
    previewFrame: {
      position: 'absolute',
      left: 14,
      right: 14,
      borderRadius: 20,
      overflow: 'hidden',
      backgroundColor: '#000',
    },
    topBar: {
      position: 'absolute',
      top: 16,
      left: 16,
      right: 16,
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    topBarRight: {
      flexDirection: 'row',
      gap: 10,
    },
    sideRail: {
      position: 'absolute',
      top: 76,
      bottom: 16,
      right: 16,
      justifyContent: 'center',
      gap: 18,
    },
    readyOverlay: {
      ...StyleSheet.absoluteFillObject,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconButtonWrap: {
      alignItems: 'center',
      gap: 4,
    },
    iconButtonFill: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconButtonFlat: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: `rgba(${hexToRgbString(colors.primary)}, 0.55)`,
    },
    iconButtonLabel: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.white,
      textShadowColor: 'rgba(0,0,0,0.4)',
      textShadowRadius: 3,
    },
    panelFlat: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      borderTopLeftRadius: 14,
      borderTopRightRadius: 14,
      paddingTop: 12,
      paddingHorizontal: 20,
      backgroundColor: colors.primary,
    },
    itemsSection: {
      overflow: 'hidden',
    },
    itemsHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    itemsTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.white,
    },
    seeAll: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.secondary,
    },
    itemsRow: {
      gap: 10,
      paddingBottom: 12,
    },
    historyThumb: {
      width: 68,
      height: 68,
      borderRadius: 14,
      overflow: 'hidden',
      backgroundColor: colors.white,
    },
    historyThumbImage: {
      width: '100%',
      height: '100%',
    },
    historyEmptyText: {
      fontSize: 12,
      color: colors.secondary,
      paddingBottom: 12,
    },
    captureRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 4,
    },
    smallCircle: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255,255,255,0.14)',
    },
    shutterOuter: {
      width: 74,
      height: 74,
      borderRadius: 37,
      borderWidth: 4,
      borderColor: colors.white,
      alignItems: 'center',
      justifyContent: 'center',
    },
    shutterOuterDisabled: {
      opacity: 0.4,
    },
    shutterInner: {
      width: 58,
      height: 58,
      borderRadius: 29,
      backgroundColor: colors.white,
    },
    generatingOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0,0,0,0.45)',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12,
    },
    generatingText: {
      color: colors.white,
      fontSize: 15,
      fontWeight: '600',
    },
    closeButton: {
      position: 'absolute',
      left: 20,
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: 'rgba(0,0,0,0.4)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    previewActions: {
      position: 'absolute',
      left: 20,
      right: 20,
      bottom: 0,
      flexDirection: 'row',
      gap: 12,
    },
    retakeButton: {
      flex: 1,
      paddingVertical: 15,
      borderRadius: 30,
      alignItems: 'center',
      backgroundColor: 'rgba(255,255,255,0.16)',
    },
    retakeButtonText: {
      color: colors.white,
      fontSize: 15,
      fontWeight: '600',
    },
    usePhotoButton: {
      flex: 1,
      paddingVertical: 15,
      borderRadius: 30,
      alignItems: 'center',
      backgroundColor: colors.accent,
    },
    usePhotoButtonDisabled: {
      opacity: 0.6,
    },
    usePhotoButtonText: {
      color: colors.white,
      fontSize: 15,
      fontWeight: '600',
    },
    permissionContainer: {
      flex: 1,
      backgroundColor: colors.background,
      paddingHorizontal: 20,
    },
    permissionClose: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.card,
    },
    permissionBody: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingBottom: 60,
    },
    permissionIconWrap: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: colors.card,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 8,
    },
    permissionTitle: {
      fontSize: 19,
      fontWeight: '700',
      color: colors.text,
    },
    permissionSubtitle: {
      fontSize: 14,
      color: colors.textMuted,
      textAlign: 'center',
      marginBottom: 16,
      paddingHorizontal: 12,
    },
    permissionButton: {
      backgroundColor: colors.primary,
      paddingVertical: 14,
      paddingHorizontal: 32,
      borderRadius: 30,
    },
    permissionButtonText: {
      color: colors.white,
      fontSize: 15,
      fontWeight: '600',
    },
  });
