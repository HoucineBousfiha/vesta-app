import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { useTheme } from '../contexts/ThemeContext';

// Shape is defined in this local coordinate space; HOOK_CENTER_Y is the y of
// the hook loop's center, used by WardrobeRail to line hangers up with the rail.
export const HANGER_WIDTH = 64;
export const HANGER_HEIGHT = 74;
export const HANGER_HOOK_CENTER_Y = 12;

// Real hangers' hooks are almost always bare metal wire regardless of the
// body's plastic color, so the default hook tone is a fixed neutral steel
// grey rather than a theme color — it's what reads as "hook" at a glance.
const DEFAULT_HOOK_COLOR = '#9BA6A6';

function darken(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = Math.max(0, Math.round(((num >> 16) & 0xff) * (1 - amount)));
  const g = Math.max(0, Math.round(((num >> 8) & 0xff) * (1 - amount)));
  const b = Math.max(0, Math.round((num & 0xff) * (1 - amount)));
  return `rgb(${r}, ${g}, ${b})`;
}

export function Hanger({ size = 1, color, hookColor }: { size?: number; color?: string; hookColor?: string }) {
  const { colors } = useTheme();
  const fill = color ?? colors.secondary;
  const shadeFill = darken(fill, 0.22);
  const stroke = hookColor ?? DEFAULT_HOOK_COLOR;
  const width = HANGER_WIDTH * size;
  const height = HANGER_HEIGHT * size;
  const gradientId = `hangerBody-${fill}`;

  return (
    <View style={[styles.wrap, { width, height }]}>
      <Svg width={width} height={height} viewBox={`0 0 ${HANGER_WIDTH} ${HANGER_HEIGHT}`}>
        <Defs>
          {/* Light-to-dark sheen so the body reads as molded plastic, not a flat cutout. */}
          <LinearGradient id={gradientId} x1="0" y1="0" x2="0.35" y2="1">
            <Stop offset="0" stopColor={fill} />
            <Stop offset="1" stopColor={shadeFill} />
          </LinearGradient>
        </Defs>

        {/* Hook — bare wire, curled tighter on one side like a real hook, not a symmetric loop */}
        <Path
          d="M34,17 C40,17 41,10 35,8 C30,6.5 26,9 26.5,13"
          stroke={stroke}
          strokeWidth={3}
          strokeLinecap="round"
          fill="none"
        />
        {/* Neck connecting the hook to the body */}
        <Path d="M32,24 L33,15" stroke={stroke} strokeWidth={3} strokeLinecap="round" fill="none" />

        {/* Solid body with rounded "shoulders" (curved, not angular) and a
            small notch at both the bottom center and the inner corners,
            like a real hanger's molded silhouette rather than a plain wedge. */}
        <Path
          d="M32,24
             Q49,29 60,56
             L50,60
             L40,50
             Q32,54.5 24,50
             L14,60
             L4,56
             Q15,29 32,24
             Z"
          fill={`url(#${gradientId})`}
        />
        {/* Highlight catching the light along the top-left shoulder */}
        <Path
          d="M12,52 Q18,34 31,26"
          stroke="#FFFFFF"
          strokeOpacity={0.35}
          strokeWidth={1.5}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
});
