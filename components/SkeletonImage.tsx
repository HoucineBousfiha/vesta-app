import { useRef, useState } from 'react';
import { Animated, ImageProps, StyleSheet, View } from 'react-native';

import { Shimmer } from './Shimmer';

// Drop-in replacement for RN's <Image> for any network-loaded (uri) image in
// this app: shows a shimmering placeholder — matching the image's own size
// and shape, via the same `style` prop the caller already passes — until the
// image finishes loading, then crossfades it in. Without this, a slow-loading
// image just pops in blank-to-loaded with nothing to indicate it's coming.
//
// Only worth using for actual network images (Supabase Storage signed URLs,
// public post images, avatars, etc.) — local file:// URIs from the camera/
// picker load near-instantly, so wrapping those (e.g. create-post.tsx's or
// onboarding/body-photo.tsx's own-photo preview) would just be a pointless
// one-frame flash. Bundled `require(...)` assets (logos, icons) don't apply
// at all — those are already in the bundle, not "downloaded".
export function SkeletonImage({ style, onLoad, onError, ...rest }: ImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const opacity = useRef(new Animated.Value(0)).current;

  const handleLoad: ImageProps['onLoad'] = (event) => {
    setIsLoaded(true);
    Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    onLoad?.(event);
  };

  const handleError: ImageProps['onError'] = (event) => {
    // Stop shimmering even on failure — an infinite shimmer over a broken
    // image (e.g. an expired signed URL) reads as stuck, not loading.
    setIsLoaded(true);
    onError?.(event);
  };

  return (
    <View style={[styles.wrap, style]}>
      {!isLoaded && <Shimmer style={StyleSheet.absoluteFill} />}
      <Animated.Image
        {...rest}
        style={[StyleSheet.absoluteFill, { opacity }]}
        onLoad={handleLoad}
        onError={handleError}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: 'hidden',
  },
});
