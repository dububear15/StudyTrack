import React, { createContext, useContext, useMemo } from 'react';
import { darkColors, lightColors, type ThemePalette } from '@/constants/colors';
import { useProfileStore, type ThemeMode } from '@/store/useProfileStore';

interface ThemeContextValue {
  themeMode: ThemeMode;
  isDark: boolean;
  palette: ThemePalette;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const defaultTheme: ThemeContextValue = {
  themeMode: 'light',
  isDark: false,
  palette: lightColors,
  setThemeMode: () => {},
  toggleTheme: () => {},
};

const ThemeContext = createContext<ThemeContextValue>(defaultTheme);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const themeMode = useProfileStore(state => state.themeMode);
  const setThemeMode = useProfileStore(state => state.setThemeMode);
  const toggleTheme = useProfileStore(state => state.toggleThemeMode);

  const value = useMemo<ThemeContextValue>(() => ({
    themeMode,
    isDark: themeMode === 'dark',
    palette: themeMode === 'dark' ? darkColors : lightColors,
    setThemeMode,
    toggleTheme,
  }), [setThemeMode, themeMode, toggleTheme]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
