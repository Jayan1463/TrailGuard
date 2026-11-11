/** TrailGuard visual design tokens. */
export const baseColors = {
  forest950: '#052e22', forest900: '#064e3b', forest800: '#065f46', forest700: '#047857',
  forest600: '#059669', forest500: '#10b981', forest200: '#a7f3d0', forest100: '#d1fae5', forest50: '#ecfdf5',
  emerald600: '#059669', emerald500: '#10b981', emerald400: '#34d399', emerald300: '#6ee7b7',
  emerald200: '#a7f3d0', emerald100: '#d1fae5', emerald50: '#ecfdf5',
  navy950: '#08111f', navy900: '#0f172a', navy800: '#1e293b', navy700: '#334155',
  navy600: '#475569', navy500: '#64748b', navy400: '#94a3b8', navy300: '#cbd5e1',
  navy200: '#e2e8f0', navy100: '#f1f5f9', navy50: '#f8fafc',
  dangerRed: '#dc2626', dangerRedLight: '#fee2e2', warningAmber: '#b45309', warningAmberLight: '#fef3c7',
  infoBlue: '#0369a1', infoBlueLight: '#e0f2fe', amber50: '#fffbeb', amber100: '#fef3c7',
  amber200: '#fde68a', amber400: '#fbbf24', amber500: '#f59e0b', amber700: '#b45309',
  amber800: '#92400e', amber900: '#78350f', crimson50: '#fef2f2', crimson100: '#fee2e2',
  crimson500: '#ef4444', crimson600: '#dc2626', crimson700: '#b91c1c', white: '#ffffff', black: '#000000',
};

export const lightColors = {
  ...baseColors, forest600: '#047857',
  cardBg: '#ffffff', elevatedBg: '#ffffff', screenBg: '#f4f7f6', surfaceMuted: '#eef3f1',
  border: '#dce5e1', borderDark: '#c7d3ce', textPrimary: '#10211b', textSecondary: '#40544c',
  textMuted: '#52675e', textLight: '#60756c', overlay: 'rgba(5, 24, 17, 0.48)',
  tabBar: 'rgba(255,255,255,0.98)', mapControl: 'rgba(255,255,255,0.96)', shadow: '#07140f',
  routeCasing: '#052e22', routePrimary: '#10b981',
};

export type ThemeColors = { [K in keyof typeof lightColors]: string };

export const darkColors: ThemeColors = {
  ...baseColors,
  forest950: '#031b14', forest900: '#073d2e', forest800: '#0a5c45', forest700: '#047857', forest600: '#34d399',
  forest50: '#102c23', forest100: '#143b2e', navy950: '#050a0e', navy900: '#0d151a',
  navy800: '#18242a', navy700: '#314149', navy600: '#5d7079', navy500: '#84969e',
  navy400: '#a4b1b7', navy300: '#c7d0d4', navy200: '#27353b', navy100: '#1a272d', navy50: '#121d22',
  infoBlue: '#7dd3fc', warningAmber: '#fbbf24',
  dangerRedLight: '#3a191c', warningAmberLight: '#382817', infoBlueLight: '#112d3d',
  amber50: '#2e2417', amber100: '#382817', crimson50: '#32181b', crimson100: '#3a191c',
  emerald50: '#0e2a22', emerald100: '#153c31', white: '#f8faf9', black: '#000000',
  cardBg: '#111c21', elevatedBg: '#17252b', screenBg: '#091116', surfaceMuted: '#142127',
  border: '#26363d', borderDark: '#35474f', textPrimary: '#f1f7f4', textSecondary: '#c0cec8',
  textMuted: '#91a39b', textLight: '#9bafa5', overlay: 'rgba(0, 0, 0, 0.68)',
  tabBar: 'rgba(13,21,26,0.98)', mapControl: 'rgba(17,28,33,0.96)', shadow: '#000000',
  routeCasing: '#031b14', routePrimary: '#34d399',
};

export const colors = lightColors;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radii = { sm: 8, md: 12, lg: 18, xl: 24, pill: 999 };
export const typography = { caption: 11, body: 14, label: 13, title: 18, display: 28 };
export const shadows = {
  soft: { shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 4 },
  raised: { shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.16, shadowRadius: 20, elevation: 8 },
};
