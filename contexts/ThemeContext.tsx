import { createContext, PropsWithChildren, useContext } from 'react';

import { lightColors, ThemeColors } from '../constants/theme';

type ThemeContextValue = {
  colors: ThemeColors;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

// The app is light-mode only. This provider/hook is kept as a thin,
// stable seam (every screen already reads colors via useTheme()) rather
// than switching every call site back to a static import.
export function ThemeProvider({ children }: PropsWithChildren) {
  return <ThemeContext.Provider value={{ colors: lightColors }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider');
  return ctx;
}
