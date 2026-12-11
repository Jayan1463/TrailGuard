import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { expedition } from './expedition';

export type Appearance = 'system' | 'dark' | 'light';
type ThemeValue = {
  appearance: Appearance;
  setAppearance: (next: Appearance) => void;
  isDark: boolean;
  palette: typeof expedition.dark | typeof expedition.light;
};
const KEY = '@trailguard/appearance/v1';
const Context = createContext<ThemeValue | null>(null);

export function ExpeditionThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [appearance, updateAppearance] = useState<Appearance>('system');
  useEffect(() => {
    AsyncStorage.getItem(KEY).then(value => {
      if (value === 'system' || value === 'dark' || value === 'light') updateAppearance(value);
    }).catch(() => undefined);
  }, []);
  const setAppearance = (next: Appearance) => {
    updateAppearance(next);
    AsyncStorage.setItem(KEY, next).catch(() => undefined);
  };
  const isDark = appearance === 'dark' || (appearance === 'system' && system !== 'light');
  const value = useMemo(() => ({ appearance, setAppearance, isDark, palette: isDark ? expedition.dark : expedition.light }), [appearance, isDark]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useExpeditionTheme() {
  const value = useContext(Context);
  if (!value) throw new Error('ExpeditionThemeProvider is required');
  return value;
}
