export const lightColors = {
  primary: '#0B4544',
  secondary: '#ABBDA3',
  accent: '#2596BE',
  accentSoft: '#DCEEF5',
  background: '#F6F2EE',
  white: '#FFFFFF',
  text: '#0B4544',
  textMuted: '#5C6B62',
  card: '#F4F6F3',
  border: '#DCE3D8',
};

export type ThemeColors = typeof lightColors;

// Static fallback for the rare spot that renders before ThemeProvider is
// mounted (or intentionally ignores theme). Prefer useTheme().colors everywhere else.
export const Colors = lightColors;
