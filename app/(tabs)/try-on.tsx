import { Ionicons } from '@expo/vector-icons';
import { CameraType, CameraView, FlashMode, useCameraPermissions } from 'expo-camera';
import { GlassView } from 'expo-glass-effect';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  GestureResponderEvent,
  Image,
  LayoutChangeEvent,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors } from '../../constants/theme';

const IS_IOS = Platform.OS === 'ios';

const ITEMS = [
  {
    id: 'jacket',
    label: 'Jacket',
    uri: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=200&q=70',
  },
  {
    id: 'denim-shirt',
    label: 'Denim Shirt',
    uri: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=200&q=70',
  },
  {
    id: 'tee',
    label: 'Tee',
    uri: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=200&q=70',
  },
  {
    id: 'sweater',
    label: 'Sweater',
    uri: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=200&q=70',
  },
];

function touchDistance(touches: GestureResponderEvent['nativeEvent']['touches']) {
  const [a, b] = touches;
  return Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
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
  return (
    <TouchableOpacity style={styles.iconButtonWrap} onPress={onPress} activeOpacity={0.8}>
      {IS_IOS ? (
        <GlassView
          style={[styles.iconButtonFill, { width: size, height: size, borderRadius: size / 2 }]}
          glassEffectStyle="regular"
          tintColor={Colors.primary}
          isInteractive
        >
          <Ionicons name={icon} size={20} color={Colors.white} />
        </GlassView>
      ) : (
        <View style={[styles.iconButtonFlat, { width: size, height: size, borderRadius: size / 2 }]}>
          <Ionicons name={icon} size={20} color={Colors.white} />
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

  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [flash, setFlash] = useState<FlashMode>('off');
  const [selectedItem, setSelectedItem] = useState(0);
  const [isCapturing, setIsCapturing] = useState(false);
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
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
  const panelBg = expandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(11, 69, 68, 1)', 'rgba(11, 69, 68, 0)'],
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

  if (capturedUri) {
    return (
      <View style={styles.container}>
        <StatusBar hidden />
        <Image source={{ uri: capturedUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        <TouchableOpacity
          style={[styles.closeButton, { top: insets.top + 8 }]}
          onPress={() => setCapturedUri(null)}
          activeOpacity={0.8}
        >
          <Ionicons name="close" size={22} color={Colors.white} />
        </TouchableOpacity>
        <View style={[styles.previewActions, { paddingBottom: insets.bottom + 24 }]}>
          <TouchableOpacity style={styles.retakeButton} onPress={() => setCapturedUri(null)}>
            <Text style={styles.retakeButtonText}>Retake</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.usePhotoButton}
            onPress={() => comingSoon('AI try-on rendering')}
          >
            <Text style={styles.usePhotoButtonText}>Use Photo</Text>
          </TouchableOpacity>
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
          <Ionicons name="close" size={22} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.permissionBody}>
          <View style={styles.permissionIconWrap}>
            <Ionicons name="camera-outline" size={32} color={Colors.primary} />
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
            <ActivityIndicator color={Colors.white} size="small" />
          </View>
        )}

        <View style={styles.topBar}>
          <GlassIconButton icon="close" onPress={() => router.push('/')} />
          <View style={styles.topBarRight}>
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
            icon="shirt-outline"
            label="Change"
            onPress={() => setSelectedItem((i) => (i + 1) % ITEMS.length)}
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
          selectedItem={selectedItem}
          setSelectedItem={setSelectedItem}
          isCapturing={isCapturing}
          isCameraReady={isCameraReady}
          onCapture={handleCapture}
          onGallery={handlePickFromGallery}
          onSeeAll={() => comingSoon('Full wardrobe browser')}
          onOptions={() => comingSoon('Capture settings')}
          itemsAnimatedStyle={{ opacity: itemsOpacity, maxHeight: itemsMaxHeight }}
          onItemsLayout={handleItemsLayout}
        />
      </Animated.View>
    </View>
  );
}

function PanelContent({
  selectedItem,
  setSelectedItem,
  isCapturing,
  isCameraReady,
  onCapture,
  onGallery,
  onSeeAll,
  onOptions,
  itemsAnimatedStyle,
  onItemsLayout,
}: {
  selectedItem: number;
  setSelectedItem: (i: number) => void;
  isCapturing: boolean;
  isCameraReady: boolean;
  onCapture: () => void;
  onGallery: () => void;
  onSeeAll: () => void;
  onOptions: () => void;
  itemsAnimatedStyle: { opacity: Animated.AnimatedInterpolation<number>; maxHeight: Animated.AnimatedInterpolation<number> };
  onItemsLayout: (event: LayoutChangeEvent) => void;
}) {
  return (
    <>
      <Animated.View style={[styles.itemsSection, itemsAnimatedStyle]} onLayout={onItemsLayout}>
        <View style={styles.itemsHeader}>
          <Text style={styles.itemsTitle}>Select an item</Text>
          <TouchableOpacity onPress={onSeeAll}>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.itemsRow}
        >
          {ITEMS.map((item, index) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.itemCard, selectedItem === index && styles.itemCardActive]}
              onPress={() => setSelectedItem(index)}
            >
              <Image source={{ uri: item.uri }} style={styles.itemImage} resizeMode="cover" />
            </TouchableOpacity>
          ))}
        </ScrollView>
      </Animated.View>

      <View style={styles.captureRow}>
        <TouchableOpacity style={styles.smallCircle} onPress={onGallery} activeOpacity={0.8}>
          <Ionicons name="images-outline" size={20} color={Colors.white} />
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
          <Ionicons name="options-outline" size={20} color={Colors.white} />
        </TouchableOpacity>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  cameraCard: {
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
    backgroundColor: 'rgba(11, 69, 68, 0.55)',
  },
  iconButtonLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.white,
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
    backgroundColor: Colors.primary,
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
    color: Colors.white,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.secondary,
  },
  itemsRow: {
    gap: 10,
    paddingBottom: 12,
  },
  itemCard: {
    width: 68,
    height: 68,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: Colors.white,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  itemCardActive: {
    borderColor: Colors.accent,
  },
  itemImage: {
    width: '100%',
    height: '100%',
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
    borderColor: Colors.white,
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
    backgroundColor: Colors.white,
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
    color: Colors.white,
    fontSize: 15,
    fontWeight: '600',
  },
  usePhotoButton: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 30,
    alignItems: 'center',
    backgroundColor: Colors.accent,
  },
  usePhotoButtonText: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: '600',
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: 20,
  },
  permissionClose: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.card,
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
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  permissionTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: Colors.text,
  },
  permissionSubtitle: {
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: 'center',
    marginBottom: 16,
    paddingHorizontal: 12,
  },
  permissionButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 30,
  },
  permissionButtonText: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: '600',
  },
});
